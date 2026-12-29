// Only synthetic fixture data is read. Each child opens its own SQLite writer.
import {once} from 'node:events';
import {observe} from '../../src/plugin.mjs';

process.send('ready');
const [{active,reading,event,at}]=await once(process,'message');
const result=await observe(event,{dir:active.data,active,read:async()=>reading,
  now:()=>at,deliver:async()=>{}});
process.send(result.advice.some(m=>m.includes('Temporary change applied')));
process.disconnect();
