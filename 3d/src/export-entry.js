/* Alleen voor tools/export-glb.mjs: maakt van elk model een GLB-bestand in de browser. */
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MODELS, ready } from './index.js';

const toBase64 = buffer => {
  const bytes = new Uint8Array(buffer);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

window.exportAll = async ids => {
  await ready();
  const exporter = new GLTFExporter();
  const files = {}, manifest = [];
  for (const entry of MODELS.filter(m => !ids || ids.includes(m.id))) {
    const model = entry.create();
    model.userData.pose?.apply(0);
    /* gedeelde hoekpunten samenvoegen: scheelt de helft tot driekwart aan bestandsgrootte */
    model.traverse(o => {
      if (!o.isMesh) return;
      let g = o.geometry.clone();
      if (!o.material.map) { g.deleteAttribute('uv'); g.deleteAttribute('uv1'); }   // geen textuur, dan ook geen uv nodig
      o.geometry = mergeVertices(g, 1e-7);
    });
    const glb = await exporter.parseAsync(model, { binary: true, onlyVisible: true });
    files[entry.id] = toBase64(glb);
    const parts = [];
    model.traverse(o => { if (o !== model && o.name && o.type === 'Group') parts.push(o.name); });
    manifest.push({
      id: entry.id, name: entry.name, category: entry.category, size: entry.size,
      dimensions: model.userData.size.map(v => Math.round(v * 10000) / 10000),
      file: `${entry.id}.glb`, movement: model.userData.pose?.label || null, parts,
    });
  }
  return { files, manifest };
};
