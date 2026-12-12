/**
 * [PT-BR]: Carregador binário progressivo e descompressor gzip da malha cortical MNI152 (LOD0 instantâneo + malha completa dividida).
 * [EN-GB]: Progressive binary loader and gzip decompressor for MNI152 cortical mesh (instant LOD0 + split full-resolution mesh).
 * [AI-CTX]: @llm-context: Decodes MBM0 (LOD0 vertices/gyrus/uint16 indices), MBMV (full 81,924 int16 vertices + uint8 gyrus), and MBMI (163,840 delta-encoded int32 triangle indices) via native DecompressionStream('gzip').
 *           @llm-invariant: Always uses relative fetch paths ('./data/...') so GitHub Pages subpath (/mozok/) and local static servers work identically.
 */
(function (global) {
    'use strict';

    async function fetchAndDecompressGzip(url) {
        const res = await fetch(url, { cache: 'default' });
        if (!res.ok) {
            throw new Error(`HTTP ${res.status} loading ${url}`);
        }
        const rawBuf = await res.arrayBuffer();
        if (rawBuf.byteLength >= 2) {
            const head = new Uint8Array(rawBuf, 0, 2);
            if (head[0] === 0x1f && head[1] === 0x8b) {
                if (typeof DecompressionStream !== 'function') {
                    throw new Error('DecompressionStream(gzip) unsupported in this browser');
                }
                const ds = new DecompressionStream('gzip');
                const decompressedStream = new Blob([rawBuf]).stream().pipeThrough(ds);
                return await new Response(decompressedStream).arrayBuffer();
            }
        }
        return rawBuf;
    }

    function alignedArray(TypedArrayCtor, buffer, offset, length) {
        const bpe = TypedArrayCtor.BYTES_PER_ELEMENT;
        if (offset % bpe === 0) {
            return new TypedArrayCtor(buffer, offset, length);
        }
        return new TypedArrayCtor(buffer.slice(offset, offset + length * bpe));
    }

    function readMagic(view) {
        return String.fromCharCode(
            view.getUint8(0),
            view.getUint8(1),
            view.getUint8(2),
            view.getUint8(3)
        );
    }

    function decodeMBM0(buffer) {
        const view = new DataView(buffer);
        const magic = readMagic(view);
        if (magic !== 'MBM0') {
            throw new Error(`Invalid LOD0 magic: ${magic}`);
        }
        const vertCount = view.getUint32(4, true);
        const triCount = view.getUint32(8, true);
        const scale = view.getFloat32(12, true);
        const invScale = 1.0 / scale;

        let offset = 16;
        const qverts = alignedArray(Int16Array, buffer, offset, vertCount * 3);
        offset += vertCount * 3 * 2;
        const qgyrus = new Uint8Array(buffer, offset, vertCount);
        offset += vertCount;
        const qidx = alignedArray(Uint16Array, buffer, offset, triCount * 3);

        const vertices = new Float32Array(vertCount * 3);
        for (let i = 0; i < vertices.length; i++) {
            vertices[i] = qverts[i] * invScale;
        }
        const gyrus = new Float32Array(vertCount);
        for (let i = 0; i < vertCount; i++) {
            gyrus[i] = qgyrus[i] / 255.0;
        }
        const indices = new Uint32Array(triCount * 3);
        for (let i = 0; i < indices.length; i++) {
            indices[i] = qidx[i];
        }

        return {
            lod: 'LOD0',
            vertexCount: vertCount,
            triangleCount: triCount,
            vertices,
            gyrus,
            indices
        };
    }

    function decodeMBMV(buffer) {
        const view = new DataView(buffer);
        const magic = readMagic(view);
        if (magic !== 'MBMV') {
            throw new Error(`Invalid MBMV magic: ${magic}`);
        }
        const vertCount = view.getUint32(4, true);
        const scale = view.getFloat32(8, true);
        const invScale = 1.0 / scale;

        let offset = 12;
        const qverts = alignedArray(Int16Array, buffer, offset, vertCount * 3);
        offset += vertCount * 3 * 2;
        const qgyrus = new Uint8Array(buffer, offset, vertCount);

        const vertices = new Float32Array(vertCount * 3);
        for (let i = 0; i < vertices.length; i++) {
            vertices[i] = qverts[i] * invScale;
        }
        const gyrus = new Float32Array(vertCount);
        for (let i = 0; i < vertCount; i++) {
            gyrus[i] = qgyrus[i] / 255.0;
        }
        return { vertexCount: vertCount, vertices, gyrus };
    }

    function decodeMBMI(buffer) {
        const view = new DataView(buffer);
        const magic = readMagic(view);
        if (magic !== 'MBMI') {
            throw new Error(`Invalid MBMI magic: ${magic}`);
        }
        const triCount = view.getUint32(4, true);
        const deltas = alignedArray(Int32Array, buffer, 8, triCount * 3);
        const indices = new Uint32Array(triCount * 3);
        let acc = 0;
        for (let i = 0; i < deltas.length; i++) {
            acc += deltas[i];
            indices[i] = acc;
        }
        return { triangleCount: triCount, indices };
    }

    async function loadLod0Mesh(basePath) {
        const base = (basePath || './data').replace(/\/+$/, '');
        const buf = await fetchAndDecompressGzip(`${base}/brain-mesh-lod0.bin.gz`);
        const mesh = decodeMBM0(buf);
        global.REAL_MNI_BRAIN = mesh;
        return mesh;
    }

    async function loadFullMesh(basePath) {
        const base = (basePath || './data').replace(/\/+$/, '');
        const [vBuf, iBuf] = await Promise.all([
            fetchAndDecompressGzip(`${base}/brain-mesh-full.verts.bin.gz`),
            fetchAndDecompressGzip(`${base}/brain-mesh-full.indices.bin.gz`)
        ]);
        const vData = decodeMBMV(vBuf);
        const iData = decodeMBMI(iBuf);
        const fullMesh = {
            lod: 'FULL',
            vertexCount: vData.vertexCount,
            triangleCount: iData.triangleCount,
            vertices: vData.vertices,
            gyrus: vData.gyrus,
            indices: iData.indices
        };
        global.REAL_MNI_BRAIN = fullMesh;
        return fullMesh;
    }

    global.MozokMeshLoader = {
        loadLod0Mesh,
        loadFullMesh
    };
})(window);
