const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
const dataPath = path.resolve(process.env.MEALCRAFT_DATA || path.join(__dirname,'.mealcraft-community.json'));
const assets = {
  '/': ['index.html','text/html; charset=utf-8'],
  '/index.html': ['index.html','text/html; charset=utf-8'],
  '/style.css': ['style.css','text/css; charset=utf-8'],
  '/app.js': ['app.js','text/javascript; charset=utf-8'],
  '/community.js': ['community.js','text/javascript; charset=utf-8']
};
const rooms = new Set(['recipes','recommendations','chat']);
let posts = [];
let queue = Promise.resolve();

function json(res,status,value) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(value));
}

async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 20000) throw new Error('Message too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function cleanText(value,max) {
  if (typeof value !== 'string' || value.length > max) throw new Error('Invalid text');
  return value.trim();
}

function validatePost(value) {
  if (!value || typeof value !== 'object' || !rooms.has(value.room)) throw new Error('Invalid community section');
  const { room } = value;
  const author = cleanText(value.author,32);
  const body = cleanText(value.body,1500);
  const title = cleanText(value.title || '',100);
  const parent = value.parent || null;
  if (!author || !body || (!parent && room !== 'chat' && !title)) throw new Error('Complete all required fields');
  if (parent && (room === 'chat' || !posts.some(post => post.id === parent && post.room === room && !post.parent))) throw new Error('Original post unavailable');
  const recipe = value.recipe || [];
  if (!Array.isArray(recipe) || recipe.length > 100 || (recipe.length && (room !== 'recipes' || parent))) throw new Error('Invalid recipe');
  const items = recipe.map(item => {
    if (!item || !Number.isInteger(item.grams) || item.grams < 1 || item.grams > 5000) throw new Error('Invalid recipe portion');
    const name = cleanText(item.name,80);
    const method = cleanText(item.method,40);
    if (!name || !method) throw new Error('Invalid recipe ingredient');
    return { name, method, grams:item.grams };
  });
  return {id:randomUUID(),time:Date.now(),room,author,body,title:parent || room === 'chat' ? '' : title,parent,recipe:items};
}

async function savePost(value) {
  const post = validatePost(value);
  const next = [...posts,post];
  const temporary = dataPath + '.tmp';
  await fs.writeFile(temporary,JSON.stringify(next),'utf8');
  await fs.rename(temporary,dataPath);
  posts = next;
  return post;
}

async function handle(req,res) {
  const pathname = new URL(req.url,'http://localhost').pathname;
  if (pathname === '/api/community') {
    if (req.method === 'GET') return json(res,200,posts);
    if (req.method !== 'POST') return json(res,405,{error:'Method not allowed'});
    if (!req.headers['content-type']?.startsWith('application/json')) return json(res,415,{error:'Expected JSON'});
    let value;
    try { value = await readBody(req); } catch { return json(res,400,{error:'Invalid or oversized message'}); }
    const operation = queue.then(() => savePost(value));
    queue = operation.catch(() => {});
    try { return json(res,201,await operation); }
    catch (error) {
      if (error.code) {
        console.error('Community storage error:',error.code);
        return json(res,503,{error:'Could not save your post. Try again.'});
      }
      return json(res,400,{error:error.message});
    }
  }
  if ((req.method === 'GET' || req.method === 'HEAD') && Object.hasOwn(assets,pathname)) {
    const [file,type] = assets[pathname];
    const data = await fs.readFile(path.join(__dirname,file));
    res.writeHead(200,{'Content-Type':type,'Content-Length':data.length,'X-Content-Type-Options':'nosniff'});
    return res.end(req.method === 'HEAD' ? undefined : data);
  }
  json(res,404,{error:'Not found'});
}

async function start() {
  try {
    posts = JSON.parse(await fs.readFile(dataPath,'utf8'));
    if (!Array.isArray(posts)) throw new Error('Invalid community data');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  http.createServer((req,res) => handle(req,res).catch(error => {
    console.error(error.message);
    if (!res.headersSent) json(res,500,{error:'Server error'});
    else res.end();
  })).listen(port,host,() => console.log('MealCraft is running at http://' + host + ':' + port));
}
start().catch(error => { console.error(error.message); process.exitCode = 1; });
