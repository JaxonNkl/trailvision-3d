import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';import ts from 'typescript';
import {prepareExpedition,createExpeditionSession} from '../src/expedition.mjs';import {formatDuration} from '../src/routeProfile.mjs';import {createTranslator} from '../src/i18n/core.mjs';
const messages=JSON.parse(fs.readFileSync(new URL('../src/i18n/messages.json',import.meta.url),'utf8'));
function fixture(){
 class Element{constructor(){this.children=[];this.attributes={};this.dataset={};this.text='';}set textContent(value){this.text=String(value);this.children=[];}get textContent(){return this.text+this.children.map(item=>typeof item==='string'?item:item.textContent).join('');}set innerHTML(value){throw Error('Use plain text');}append(...items){for(const item of items){if(typeof item!=='string')item.parent=this;this.children.push(item);}}replaceChildren(){this.children=[];this.text='';}setAttribute(key,value){this.attributes[key]=value;}focus(){}remove(){if(this.parent)this.parent.children=this.parent.children.filter(item=>item!==this);}}
 const app=new Element(),events=new Map(),windowEvents=new Map(),positions=[];let watches=0,clears=0,success,error,closed=0,language='pl';
 const geo={watchPosition(ok,bad){watches++;success=ok;error=bad;return 0;},clearWatch(){clears++;}};
 const doc={hidden:false,createElement:()=>new Element(),getElementById:()=>app,addEventListener:(key,fn)=>events.set(key,fn),removeEventListener:key=>events.delete(key)};
 const options={route:{points:[[15,50,100],[15.01,50,200]],hasElevation:true},name:'Test <szlaku>',position:(...args)=>positions.push(args),fit(){},locate(){},close(){closed++;},geo};
 const context=vm.createContext({options,document:doc,navigator:{geolocation:geo},window:{addEventListener:(key,fn)=>windowEvents.set(key,fn),removeEventListener:key=>windowEvents.delete(key)},prepareExpedition,createExpeditionSession,formatDuration,t:value=>createTranslator(messages,language).text(value),currentLocale:()=>language==='pl'?'pl-PL':language==='de'?'de-DE':'en-GB',Intl,setInterval:()=>1,clearInterval(){}});
 const source=fs.readFileSync(new URL('../src/expeditionUi.ts',import.meta.url),'utf8').replace(/^import.*;\n/gm,'').replace('export function installExpedition','function installExpedition');
 const ui=vm.runInContext(ts.transpileModule(source+'\ninstallExpedition(options)',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context),card=app.children[0],buttons=card.children[6].children;
 return {ui,app,card,buttons,doc,positions,watches:()=>watches,clears:()=>clears,closed:()=>closed,fix(){success({coords:{longitude:15.002,latitude:50,accuracy:5},timestamp:Date.now()});},error:code=>error({code}),visibility(){events.get('visibilitychange')?.();},pagehide:persisted=>windowEvents.get('pagehide')?.({persisted}),language:value=>{language=value;events.get('trailvision:language')?.();}};
}
test('hike card does not request GPS on opening; start/visibility/resume/end manage a single watch',()=>{
 const f=fixture();assert.equal(f.watches(),0);assert.match(f.card.textContent,/Trasa gotowa/);assert.equal(f.card.children[1].attributes.translate,'no');
 f.buttons[0].onclick();assert.equal(f.watches(),1);f.fix();assert.match(f.card.textContent,/Dokładność GPS: ±5 m/);assert.equal(f.buttons[1].disabled,false);
 f.doc.hidden=true;f.visibility();assert.equal(f.clears(),1);assert.match(f.card.textContent,/GPS wstrzymany po ukryciu/);assert.equal(f.positions.at(-1)[0],null);
 f.doc.hidden=false;f.visibility();assert.equal(f.watches(),1);f.buttons[0].onclick();assert.equal(f.watches(),2);f.buttons[3].onclick();assert.equal(f.clears(),2);assert.equal(f.app.children.length,0);assert.equal(f.closed(),1);f.fix();assert.equal(f.positions.at(-1)[0],null);
});
test('back-forward cache preserves the card and never auto-starts or silently resumes GPS',()=>{
 const f=fixture();f.pagehide(true);assert.equal(f.app.children.length,1);assert.match(f.card.textContent,/Trasa gotowa/);assert.equal(f.watches(),0);
 f.buttons[0].onclick();f.pagehide(true);assert.equal(f.clears(),1);assert.equal(f.app.children.length,1);assert.match(f.card.textContent,/GPS wstrzymany po ukryciu/);f.buttons[0].onclick();assert.equal(f.watches(),2);f.pagehide(false);assert.equal(f.app.children.length,0);assert.equal(f.clears(),2);
});
test('permission denial clears the marker and has Polish, English and German recovery messages',()=>{
 const f=fixture();f.buttons[0].onclick();f.error(1);assert.match(f.card.textContent,/Brak zgody na lokalizację/);assert.equal(f.positions.at(-1)[0],null);
 f.language('en');assert.match(f.card.textContent,/Location permission denied/);f.language('de');assert.match(f.card.textContent,/Standortzugriff verweigert/);assert.equal(f.card.children[1].textContent,'Test <szlaku>');f.ui.dispose();
});
