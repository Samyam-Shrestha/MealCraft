const nutrients = [
  ['Calories', 'kcal'], ['Protein', 'g'], ['Carbohydrates', 'g', 275],
  ['Total fat', 'g', 78], ['Fiber', 'g', 28], ['Total sugars', 'g'],
  ['Saturated fat', 'g', 20], ['Sodium', 'mg', 2300], ['Cholesterol', 'mg', 300],
  ['Calcium', 'mg', 1300], ['Iron', 'mg', 18], ['Potassium', 'mg', 4700],
  ['Vitamin C', 'mg', 90], ['Vitamin D', 'mcg', 20], ['Trans fat', 'g'],
  ['Added sugars', 'g', 50]
];

const categories = {
  Vegetables: '#e6f0d9', Proteins: '#f7e7d8', Grains: '#f3eddc',
  Fruits: '#fae5df', Sauces: '#f6ead2', Dairy: '#e7edf7', Seasonings: '#eee6f3'
};

// Approximate generic nutrition values per 100 g in the stated form.
const foods = [
  ['Broccoli','🥦','Vegetables','raw','earthy',80,[34,2.8,6.6,.4,2.6,1.7,.04,33,0,47,.73,316,89.2,0,0,0]],
  ['Chicken breast','🍗','Proteins','cooked, skinless','savory',120,[165,31,0,3.6,0,0,1,74,85,15,1,256,0,.1,null,0]],
  ['White rice','🍚','Grains','cooked','mild',100,[130,2.7,28.2,.3,.4,.1,.08,1,0,10,.2,35,0,0,0,0]],
  ['Avocado','🥑','Fruits','raw','rich',50,[160,2,8.5,14.7,6.7,.7,2.1,7,0,12,.55,485,10,0,0,0]],
  ['Cherry tomatoes','🍅','Vegetables','raw','tangy',70,[18,.9,3.9,.2,1.2,2.6,.03,5,0,10,.27,237,13.7,0,0,0]],
  ['Salmon','🐟','Proteins','cooked','savory',120,[206,22.1,0,12.4,0,0,2.4,61,63,15,.34,384,0,13,null,0]],
  ['Carrot','🥕','Vegetables','raw','sweet',60,[41,.9,9.6,.2,2.8,4.7,.04,69,0,33,.3,320,5.9,0,0,0]],
  ['Red bell pepper','🫑','Vegetables','raw','sweet',70,[31,1,6,.3,2.1,4.2,.03,4,0,7,.43,211,127.7,0,0,0]],
  ['Tofu','🧈','Proteins','firm, calcium-set','mild',110,[144,17.3,2.8,8.7,2.3,.6,1.3,14,0,683,2.66,237,.2,0,0,0]],
  ['Quinoa','🥣','Grains','cooked','earthy',100,[120,4.4,21.3,1.9,2.8,.9,.23,7,0,17,1.49,172,0,0,0,0]],
  ['Egg','🥚','Proteins','hard-boiled','savory',50,[155,12.6,1.1,10.6,0,1.1,3.3,124,373,50,1.19,126,0,2.2,null,0]],
  ['Mango','🥭','Fruits','raw','sweet',80,[60,.8,15,.4,1.6,13.7,.09,1,0,11,.16,168,36.4,0,0,0]],
  ['Banana','🍌','Fruits','raw','sweet',100,[89,1.1,22.8,.3,2.6,12.2,.11,1,0,5,.26,358,8.7,0,0,0]],
  ['Olive oil','🫒','Sauces','as sold','rich',10,[884,0,0,100,0,0,13.8,2,0,1,.56,1,0,0,0,0]],
  ['Soy sauce','🫗','Sauces','regular','salty',10,[53,8.1,4.9,.6,.8,.4,.07,5493,0,33,1.45,435,0,0,0,null]],
  ['Lemon juice','🍋','Sauces','raw','tangy',15,[22,.4,6.9,.2,.3,2.5,.04,1,0,6,.08,103,38.7,0,0,0]],
  ['Greek yogurt','🥛','Dairy','plain, nonfat','tangy',80,[59,10.2,3.6,.4,0,3.2,.12,36,5,110,.07,141,0,0,null,0]],
  ['Garlic','🧄','Seasonings','raw','pungent',5,[149,6.4,33.1,.5,2.1,1,.09,17,0,181,1.7,401,31.2,0,0,0]]
].map(([name, icon, category, form, flavor, portion, values], id) => ({ id, name, icon, category, form, flavor, portion, values }));

const methods = ['As listed', 'Boiled', 'Steamed', 'Sautéed', 'Pan-fried', 'Deep-fried', 'Air-fried', 'Roasted', 'Grilled', 'Baked', 'Raw'];
const cookedMethods = methods.slice(0, -1);
const defaultMethods = { Vegetables: 'Steamed', Proteins: 'Grilled', Grains: 'As listed' };
const byId = id => document.getElementById(id);
const number = value => Math.round(value * 10) / 10;
const maxPortion = 5000;
let meal = [];
let category = 'All';
let scoreShown = false;
let detailsOpen = false;

try {
  const saved = JSON.parse(localStorage.getItem('mealcraft-meal'));
  if (Array.isArray(saved)) {
    meal = saved.filter(row => row && foods[row.id] && Number.isInteger(row.grams) &&
      row.grams >= 1 && row.grams <= maxPortion && allowedMethods(foods[row.id]).includes(row.method));
  }
} catch {}

function allowedMethods(food) {
  if (['Dairy', 'Sauces', 'Seasonings'].includes(food.category)) return ['As listed'];
  return food.form.startsWith('raw') ? methods : cookedMethods;
}

function drawCatalog() {
  const query = byId('search').value.trim().toLowerCase();
  const list = foods.filter(food => (category === 'All' || food.category === category) &&
    [food.name, food.category, food.form].some(text => text.toLowerCase().includes(query)));
  byId('catalog-title').textContent = category === 'All' ? 'All ingredients' : category;
  byId('count').textContent = list.length + (list.length === 1 ? ' ingredient' : ' ingredients');
  byId('catalog').innerHTML = list.map(food => {
    const [kcal, protein, carbs, fat] = food.values;
    return `<article class="ingredient" style="--tile:${categories[food.category]}">
      <button class="ingredient-info" data-add="${food.id}" aria-label="Add ${food.name}">
        <span class="food-art" aria-hidden="true">${food.icon}</span>
        <span class="food-copy"><strong>${food.name}</strong><small>${kcal} kcal per 100 g<br>${protein} g P · ${carbs} g C · ${fat} g F</small></span>
      </button><button class="add" data-add="${food.id}" aria-label="Add ${food.name}">+</button><button class="food-facts" data-info="${food.id}" aria-label="Nutrition facts for ${food.name}">ⓘ Nutrition</button></article>`;
  }).join('') || '<div class="empty">No ingredients match your search.</div>';
}

function drawFilters() {
  byId('filters').innerHTML = ['All', ...Object.keys(categories)].map(name =>
    `<button class="${name === category ? 'active' : ''}" aria-pressed="${name === category}" data-category="${name}">${name}</button>`
  ).join('');
}

function facts(values) {
  return `<table class="facts"><thead><tr><th scope="col">Nutrient</th><th scope="col">Amount</th><th scope="col">% DV</th></tr></thead><tbody>
    ${nutrients.map(([name, unit, dv], i) => `<tr><th scope="row">${name}</th><td>${values[i] === null ? 'Unknown' : number(values[i]) + ' ' + unit}</td><td>${dv && values[i] !== null ? Math.round(values[i] / dv * 100) + '%' : '—'}</td></tr>`).join('')}
    </tbody></table>`;
}

function totalNutrition() {
  return nutrients.map((_, i) => meal.reduce((total, row) => {
    const value = foods[row.id].values[i];
    return total === null || value === null ? null : total + value * row.grams / 100;
  }, 0));
}

function drawNutrition() {
  if (!meal.length) {
    byId('nutrition').innerHTML = '<h3>Nutrition overview</h3><p class="muted">Add ingredients to see the meal’s totals.</p>';
    return;
  }
  const totals = totalNutrition();
  const flags = [[7, 'sodium'], [6, 'saturated fat'], [15, 'added sugar']].filter(([i]) =>
    totals[i] !== null && totals[i] >= nutrients[i][2] * .2).map(([, name]) => name);
  const hasProduce = meal.some(row => ['Vegetables', 'Fruits'].includes(foods[row.id].category) && row.grams >= 40);
  const assessment = flags.length ? 'Watch portion size. This meal contains at least 20% of the daily value for ' + flags.join(', ') + '.'
    : hasProduce && totals[1] >= 10 && totals[4] >= 4 ? 'This meal includes produce, protein, and fiber.'
    : 'Build a more balanced plate with a vegetable or fruit, a protein source, and a fiber-rich ingredient.';
  byId('nutrition').innerHTML = `<h3>Nutrition overview</h3><p class="muted">Estimated totals for the full meal</p>
    <div class="stats">${['Calories', 'Protein', 'Carbs', 'Fat'].map((label, i) =>
      `<div><strong>${number(totals[i])}${i ? ' g' : ''}</strong>${label}</div>`).join('')}</div>
    <div class="assessment"><strong>Nutrition check</strong><p>${assessment}</p></div>
    <details ${detailsOpen ? 'open' : ''}><summary>View full nutrition facts</summary>${facts(totals)}</details>
    <p class="muted source">Use the weight in the listed form. Add cooking oil separately to count the amount eaten. Values do not model nutrient changes from cooking. <a href="https://fdc.nal.usda.gov/">USDA FoodData Central</a> · <a href="https://www.fda.gov/food/nutrition-facts-label/daily-value-nutrition-and-supplement-facts-labels">FDA Daily Values</a></p>`;
  byId('nutrition').querySelector('details').addEventListener('toggle', event => {
    detailsOpen = event.currentTarget.open;
  });
}

function drawMeal() {
  byId('meal').innerHTML = meal.map((row, index) => {
    const food = foods[row.id];
    return `<div class="meal-row" data-index="${index}">
      <div class="row-title"><span aria-hidden="true">${food.icon}</span><strong>${food.name}</strong><button data-remove aria-label="Remove ${food.name}">×</button></div>
      <div class="row-fields"><label>Grams<input type="number" min="1" max="${maxPortion}" step="1" value="${row.grams}" data-grams aria-label="Grams of ${food.name}"></label>
      <label>Cooking method<select aria-label="Cooking method for ${food.name}">${allowedMethods(food).map(method =>
        `<option ${method === row.method ? 'selected' : ''}>${method}</option>`).join('')}</select></label></div>
      <p class="muted" style="margin-top:5px">Weight basis · ${food.form}</p>
      </div>`;
  }).join('') || '<div class="empty">Your plate is empty. Add ingredients from the pantry.</div>';
  byId('taste').disabled = byId('clear').disabled = meal.length === 0;
}

function predictTaste() {
  const totalGrams = meal.reduce((sum, row) => sum + row.grams, 0);
  const flavors = {};
  meal.forEach(row => {
    const flavor = foods[row.id].flavor;
    const intensity = { salty: 9, pungent: 7, tangy: 2.5, mild: .35 }[flavor] ?? 1;
    flavors[flavor] = (flavors[flavor] || 0) + row.grams / totalGrams * intensity;
    if (['Grilled', 'Pan-fried', 'Roasted', 'Sautéed', 'Air-fried', 'Deep-fried'].includes(row.method)) {
      flavors.toasty = (flavors.toasty || 0) + row.grams / totalGrams * .45;
    }
  });
  const prominent = Object.keys(flavors).filter(flavor => flavors[flavor] >= .13)
    .sort((left, right) => flavors[right] - flavors[left]);
  const dominant = prominent[0];
  const overpowering = ['salty', 'pungent', 'tangy'].includes(dominant) && flavors[dominant] > .7;
  const hasBanana = meal.some(row => foods[row.id].name === 'Banana' && row.grams / totalGrams > .18);
  const clash = hasBanana && (flavors.salty > .2 || flavors.pungent > .2);
  const crisp = meal.some(row => ['Deep-fried', 'Air-fried', 'Pan-fried', 'Roasted'].includes(row.method));
  const score = Math.max(1, Math.min(9.5, 5.8 + Math.min(prominent.length - 1, 4) * .65
    + (crisp ? .4 : 0) - (overpowering ? 2.2 : 0) - (clash ? 2.5 : 0)));
  const suggestion = overpowering ? 'Use less of the ' + dominant + ' ingredient or add a mild base such as rice.'
    : clash ? 'Try serving the banana separately so its sweetness stays distinct.'
    : !flavors.tangy && flavors.savory ? 'Try a splash of lemon juice to brighten the savory ingredients.'
    : !crisp ? 'Try roasting or air-frying a vegetable for some texture contrast.'
    : 'Taste as you season and adjust the strongest flavor a little at a time.';
  return { score, profile: prominent.slice(0, 3).join(', '), suggestion };
}

function drawTaste() {
  if (!scoreShown || !meal.length) {
    byId('feedback').innerHTML = '';
    return;
  }
  const { score, profile, suggestion } = predictTaste();
  const verdict = score >= 7.5 ? 'Likely to work well' : score >= 5.5 ? 'Worth a small taste test' : 'Unusual flavor pairing';
  byId('feedback').innerHTML = `<div class="result"><strong>${score.toFixed(1)} / 10</strong> · ${verdict}<p>Predicted flavor profile: ${profile}.</p><p><b>Try this:</b> ${suggestion}</p><p class="muted">Rule-based taste estimate</p></div>`;
}

function updateMeal(redraw = true) {
  drawBowl();
  try { localStorage.setItem('mealcraft-meal', JSON.stringify(meal)); } catch {}
  if (redraw) drawMeal();
  drawNutrition();
  drawTaste();
}

function openDialog(content) {
  byId('dialog-content').innerHTML = content;
  byId('dialog').showModal();
}

byId('filters').addEventListener('click', event => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  category = button.dataset.category;
  drawFilters();
  Array.from(byId('filters').children).find(item => item.dataset.category === category).focus();
  drawCatalog();
});
byId('search').addEventListener('input', drawCatalog);
byId('catalog').addEventListener('click', event => {
  const add = event.target.closest('[data-add]');
  const info = event.target.closest('[data-info]');
  if (add) {
    const food = foods[add.dataset.add];
    const method = food.form.startsWith('hard-boiled') ? 'As listed' : defaultMethods[food.category] || 'As listed';
    const existing = meal.find(row => row.id === food.id && row.method === method);
    if (existing && existing.grams === maxPortion) return;
    if (existing) existing.grams = Math.min(maxPortion, existing.grams + food.portion);
    else meal.push({id: food.id, grams: food.portion, method});
    updateMeal();
    animateIngredient(food);
  }
  if (info) {
    const food = foods[info.dataset.info];
    openDialog(`<h2>${food.name}</h2><p>Estimated nutrition per 100 g · ${food.form}</p>${facts(food.values)}`);
  }
});
byId('meal').addEventListener('change', event => {
  const row = meal[event.target.closest('[data-index]').dataset.index];
  if (event.target.matches('select')) row.method = event.target.value;
  else {
    const grams = event.target.valueAsNumber;
    if (Number.isFinite(grams)) row.grams = Math.max(1, Math.min(maxPortion, Math.round(grams)));
    event.target.value = row.grams;
  }
  updateMeal(false);
});
byId('meal').addEventListener('click', event => {
  if (!event.target.closest('[data-remove]')) return;
  meal.splice(Number(event.target.closest('[data-index]').dataset.index), 1);
  if (!meal.length) scoreShown = false;
  updateMeal();
});
byId('clear').addEventListener('click', () => {
  meal = [];
  scoreShown = false;
  updateMeal();
});
byId('taste').addEventListener('click', () => {
  scoreShown = true;
  drawTaste();
});
byId('help').addEventListener('click', () => openDialog(
  '<h2>How it works</h2><ol><li>Add ingredients using the + buttons. Select Nutrition on an ingredient for its nutrition facts.</li><li>Set each portion in grams and choose a cooking method.</li><li>Select Predict taste for a score, flavor profile, and suggestion. Nutrition totals update as you edit the meal.</li></ol>'
));
byId('close').addEventListener('click', () => byId('dialog').close());

drawFilters();
drawCatalog();
drawMeal();
drawNutrition();


function bowlPosition(index) {
  const positions = [[32,70,-18],[50,66,13],[68,71,18],[40,86,-8],[59,87,-22],[24,83,10],[76,83,-11],[49,47,-12],[62,50,20],[35,47,15]];
  const [x,y,turn] = positions[index % positions.length];
  return {x: x + '%', y: y + 'px', turn: turn + 'deg'};
}

function placeBowlFood(element, index) {
  const position = bowlPosition(index);
  element.style.setProperty('--x', position.x);
  element.style.setProperty('--y', position.y);
  element.style.setProperty('--turn', position.turn);
}

function drawBowl() {
  const contents = byId('bowl-contents');
  contents.replaceChildren();
  meal.slice(-10).forEach((row,index) => {
    const icon = document.createElement('span');
    icon.className = 'bowl-food';
    icon.textContent = foods[row.id].icon;
    placeBowlFood(icon,index);
    contents.append(icon);
  });
  byId('bowl-count').textContent = meal.length + (meal.length === 1 ? ' ingredient' : ' ingredients');
  byId('bowl-caption').textContent = meal.length ? meal.reduce((sum,row) => sum + row.grams,0) + ' g in your bowl' : 'Add ingredients to fill your bowl.';
}

let bowlPopupTimer;
function animateIngredient(food) {
  const drop = document.createElement('span');
  drop.className = 'bowl-drop';
  drop.textContent = food.icon;
  const visibleRows = meal.slice(-10);
  const index = visibleRows.findIndex(row => row.id === food.id);
  placeBowlFood(drop, index < 0 ? 0 : index);
  const bowl = byId('bowl-contents');
  const resting = bowl.children[index];
  if (resting) resting.style.visibility = 'hidden';
  const studio = bowl.closest('.bowl-studio');
  studio.classList.add('dropping');
  clearTimeout(bowlPopupTimer);
  byId('bowl-animation').append(drop);
  setTimeout(() => {
    drop.remove();
    if (resting) resting.style.visibility = '';
  }, 660);
  bowlPopupTimer = setTimeout(() => studio.classList.remove('dropping'), 1250);
}

drawFilters();
drawCatalog();
drawMeal();
drawNutrition();
drawBowl();



