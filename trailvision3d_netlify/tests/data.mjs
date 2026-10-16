import {readFileSync} from 'node:fs';
export function readData(name){return JSON.parse(readFileSync(new URL('../public/data/'+name,import.meta.url)));}
export function readRegionalGraph(){const d=readData('routing.json');return {...d,nodes:d.nodeFiles?d.nodeFiles.flatMap(readData):d.nodes,links:d.linkFiles?d.linkFiles.flatMap(readData):d.links};}
export function readCatalogue(name){const d=readData(name+'.json');return d.files?d.files.flatMap(readData):d.elements;}
