import {spawn} from 'node:child_process';
const children=[spawn(process.execPath,['server/index.mjs'],{stdio:'inherit'}),spawn(process.execPath,['node_modules/vite/bin/vite.js',...process.argv.slice(2)],{stdio:'inherit'})];
let stopping=false;function stop(code=0){if(stopping)return;stopping=true;children.forEach(p=>p.kill());process.exit(code);}
children.forEach(p=>{p.on('error',()=>stop(1));p.on('exit',c=>stop(c||0));});process.on('SIGINT',()=>stop());process.on('SIGTERM',()=>stop());
