const rooms = {
  recipes: {title:'Shared recipes', description:'Post your creations and ask other cooks for feedback.', button:'Share recipe', label:'Recipe name', body:'Recipe instructions'},
  recommendations: {title:'Meal recommendations', description:'Ask what to eat or suggest a meal for someone else.', button:'Post recommendation', label:'Topic', body:'Your question or recommendation'},
  chat: {title:'Community chat', description:'Say hello and chat with everyone in the kitchen.', button:'Send message', body:'Message'}
};
const offline = location.protocol === 'file:';
const storageKey = 'mealcraft-community-posts';
let activeRoom = 'recipes';
let posts = [];
let replyTo = null;
let pending = false;

function loadLocalPosts() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(data) ? data : [];
  } catch { return []; }
}
function localSave(post) {
  const data = loadLocalPosts();
  data.push({...post,id:crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random(), time:Date.now()});
  localStorage.setItem(storageKey,JSON.stringify(data));
}
function element(tag,className,text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}
function setStatus(text) { byId('connection-status').textContent = text; }
function addReply(parent,post) {
  const line = element('p');
  line.append(element('strong','',post.author + ' · '),document.createTextNode(post.body));
  parent.append(line);
}
function drawCommunity() {
  const feed = byId('community-feed');
  const atBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 50;
  feed.replaceChildren();
  const list = posts.filter(post => post.room === activeRoom && !post.parent);
  if (!list.length) feed.append(element('p','community-empty','No posts yet. Start the conversation!'));
  list.forEach(post => {
    const card = element('article','community-post');
    const author = element('div','post-author');
    author.append(element('span','avatar',post.author.charAt(0).toUpperCase()),element('strong','',post.author));
    const time = element('time','',new Date(post.time).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}));
    time.dateTime = new Date(post.time).toISOString();
    author.append(time);
    card.append(author);
    if (post.title) card.append(element('h4','',post.title));
    card.append(element('p','post-body',post.body));
    if (post.recipe?.length) {
      const attachment = element('div','recipe-attachment');
      attachment.append(element('strong','','Meal ingredients'));
      const list = element('ul');
      post.recipe.forEach(item => list.append(element('li','',item.name + ' · ' + item.grams + ' g · ' + item.method)));
      attachment.append(list);
      card.append(attachment);
    }
    if (activeRoom !== 'chat') {
      const replies = posts.filter(item => item.parent === post.id && item.room === activeRoom);
      if (replies.length) {
        const replyList = element('div','post-replies');
        replies.forEach(item => addReply(replyList,item));
        card.append(replyList);
      }
      const button = element('button','post-reply','Reply');
      button.type = 'button';
      button.addEventListener('click',() => beginReply(post));
      card.append(button);
    }
    feed.append(card);
  });
  if (activeRoom === 'chat' && atBottom) feed.scrollTop = feed.scrollHeight;
}
function beginReply(post) {
  replyTo = post;
  syncComposer();
  byId('post-body').focus();
}
function syncComposer() {
  const room = rooms[activeRoom];
  byId('community-room-title').textContent = room.title;
  byId('community-room-desc').textContent = room.description + (offline ? ' Start the server to connect with other users.' : '');
  byId('post-title-label').hidden = activeRoom === 'chat' || !!replyTo;
  byId('post-title').required = !byId('post-title-label').hidden;
  byId('post-title-label').firstChild.textContent = room.label || '';
  byId('attach-label').hidden = activeRoom !== 'recipes' || !!replyTo;
  byId('post-body-text').textContent = replyTo ? 'Reply' : room.body;
  byId('post-submit').textContent = replyTo ? 'Send reply' : room.button;
  byId('community-form').querySelector('.reply-banner')?.remove();
  if (replyTo) {
    const banner = element('div','reply-banner','Replying to ' + replyTo.author);
    const cancel = element('button','','Cancel');
    cancel.type = 'button';
    cancel.addEventListener('click',() => { replyTo = null; syncComposer(); });
    banner.append(cancel);
    byId('community-form').prepend(banner);
  }
  byId('community-tabs').querySelectorAll('[data-room]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.room === activeRoom)));
}
async function refreshCommunity() {
  if (pending) return;
  if (offline) {
    posts = loadLocalPosts();
    setStatus('Local preview · same browser');
    drawCommunity();
    return;
  }
  try {
    const response = await fetch('/api/community', {cache:'no-store'});
    if (!response.ok) throw new Error('Connection failed');
    const next = await response.json();
    if (JSON.stringify(next) !== JSON.stringify(posts)) {
      posts = next;
      drawCommunity();
    }
    setStatus('Connected');
  } catch {
    setStatus('Disconnected');
  }
}
byId('community-tabs').addEventListener('click',event => {
  const button = event.target.closest('[data-room]');
  if (!button) return;
  activeRoom = button.dataset.room;
  replyTo = null;
  byId('community-form').reset();
  byId('community-error').textContent = '';
  syncComposer();
  drawCommunity();
});
try { byId('display-name').value = localStorage.getItem('mealcraft-display-name') || ''; } catch {}
byId('display-name').addEventListener('change',() => {
  try { localStorage.setItem('mealcraft-display-name',byId('display-name').value.trim()); } catch {}
});
byId('community-form').addEventListener('submit',async event => {
  event.preventDefault();
  if (pending) return;
  const error = byId('community-error');
  const author = byId('display-name').value.trim();
  const title = byId('post-title-label').hidden ? '' : byId('post-title').value.trim();
  const body = byId('post-body').value.trim();
  if (!author || !body || (byId('post-title').required && !title)) {
    error.textContent = 'Enter a display name and complete your message.';
    if (!author) byId('display-name').focus();
    return;
  }
  const recipe = !byId('attach-label').hidden && byId('attach-meal').checked
    ? meal.map(row => ({name:foods[row.id].name, grams:row.grams, method:row.method})) : [];
  const post = {room:activeRoom,author,title,body,recipe,parent:replyTo?.id || null};
  pending = true;
  byId('post-submit').disabled = true;
  error.textContent = 'Sending…';
  try {
    if (offline) localSave(post);
    else {
      const response = await fetch('/api/community',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(post)});
      if (!response.ok) throw new Error((await response.json()).error || 'Could not post');
    }
    byId('community-form').reset();
    replyTo = null;
    syncComposer();
    error.textContent = offline ? 'Saved in this browser.' : 'Posted.';
  } catch (err) {
    error.textContent = err.message || 'Unable to post. Try again.';
  } finally {
    pending = false;
    byId('post-submit').disabled = false;
    await refreshCommunity();
    if (activeRoom === 'chat') byId('community-feed').scrollTop = byId('community-feed').scrollHeight;
  }
});
if (offline) byId('community-room-desc').title = 'Run the MealCraft server for shared posts across users.';
syncComposer();
drawCommunity();
refreshCommunity();
if (offline) {
  setStatus('Local preview · same browser');
  window.addEventListener('storage',event => { if (event.key === storageKey) refreshCommunity(); });
} else setInterval(refreshCommunity,2500);

