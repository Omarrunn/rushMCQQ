
(function(){
  'use strict';

  function getData(){
    // Tries common globals; your uploaded file defines window.MCQAPP
    if (window.MCQAPP && Array.isArray(window.MCQAPP.chapters)) return window.MCQAPP;
    if (window.MCQAPP_DATA && Array.isArray(window.MCQAPP_DATA.chapters)) return window.MCQAPP_DATA;
    if (window.DATA && Array.isArray(window.DATA.chapters)) return window.DATA;
    console.error("MCQ data object not found. Expected window.MCQAPP or similar with { chapters: [...] }");
    return { chapters: [] };
  }

  const state = {
    data: getData(),
    chapterIndex: null,
    qIndex: 0,
    selected: {} // map key `${chapterIndex}:${qIndex}` -> "A"/"B"/"C"/"D"
  };

  const app = document.getElementById('app');
  const btnPrev = document.getElementById('btnPrev');
  const btnNext = document.getElementById('btnNext');
  const btnBackChapters = document.getElementById('btnBackChapters');

  // Renderers
  function renderChapters(){
    btnBackChapters.classList.add('hidden');
    btnPrev.disabled = true;
    btnNext.textContent = 'Next';
    app.innerHTML = '';

    const grid = document.createElement('div');
    grid.className = 'grid';
    state.data.chapters.forEach((ch, idx)=>{
      const card = document.createElement('div');
      card.className='chapter';
      card.innerHTML = `<div class="name">${ch.title || ('Chapter ' + (idx+1))}</div>`;
      card.addEventListener('click', ()=>{
        state.chapterIndex = idx;
        state.qIndex = 0;
        renderQuestion();
      });
      grid.appendChild(card);
    });
    app.appendChild(grid);
  }

  function currentChapter(){
    return state.data.chapters[state.chapterIndex];
  }

  function currentQ(){
    const ch = currentChapter();
    if (!ch) return null;
    return ch.questions[state.qIndex] || null;
  }

  function saveSelection(letter){
    const key = `${state.chapterIndex}:${state.qIndex}`;
    state.selected[key] = letter;
  }

  function getSelection(){
    const key = `${state.chapterIndex}:${state.qIndex}`;
    return state.selected[key];
  }

  function renderQuestion(){
    btnBackChapters.classList.remove('hidden');
    const ch = currentChapter();
    if (!ch){ renderChapters(); return; }

    btnPrev.disabled = state.qIndex <= 0;
    btnNext.textContent = (state.qIndex >= ch.questions.length-1) ? 'Finish' : 'Next';

    const q = currentQ();
    if (!q){ renderChapters(); return; }

    app.innerHTML = '';
    const card = document.createElement('div');
    card.className = 'card';

    const total = ch.questions.length;
    const header = document.createElement('div');
    header.className = 'progress';
    header.innerHTML = `<strong>${ch.title}</strong> <span style="margin-left:auto">${state.qIndex+1} / ${total}</span>`;

    const barWrap = document.createElement('div');
    barWrap.className='bar';
    const bar = document.createElement('span');
    bar.style.width = (((state.qIndex+1)/total)*100).toFixed(1) + '%';
    barWrap.appendChild(bar);

    const qEl = document.createElement('div');
    qEl.className='question';
    qEl.textContent = q.question || q.q || 'Question';

    const opts = document.createElement('div');
    opts.className='options';

    const letters = ['A','B','C','D','E'];
    const answers = q.options || q.choices || q.answers || [];
    const correct = (q.answer || q.correct || '').toString().trim().toUpperCase();

    answers.forEach((text, i)=>{
      const letter = letters[i] || String.fromCharCode(65+i);
      const row = document.createElement('div');
      row.className='option';
      row.innerHTML = `<div class="badge">${letter}</div><div class="text">${text}</div>`;

      row.addEventListener('click', ()=>{
        // On pick -> highlight
        const picked = letter;
        const children = Array.from(opts.children);
        children.forEach(c => c.classList.remove('correct','wrong'));

        if (picked === correct){
          row.classList.add('correct');
        }else{
          row.classList.add('wrong');
          // also mark correct
          const idxCorrect = letters.indexOf(correct);
          if (idxCorrect >= 0 && children[idxCorrect]) children[idxCorrect].classList.add('correct');
        }
        saveSelection(picked);
      });

      // if already selected earlier, restore colors
      const saved = getSelection();
      if (saved){
        if (saved === correct) row.classList.add('correct');
        else{
          if (saved === letter) row.classList.add('wrong');
          if (letter === correct) row.classList.add('correct');
        }
      }

      opts.appendChild(row);
    });

    card.appendChild(header);
    card.appendChild(barWrap);
    card.appendChild(qEl);
    card.appendChild(opts);
    app.appendChild(card);
  }

  // Nav handlers
  btnPrev.addEventListener('click', ()=>{
    if (state.chapterIndex == null) return;
    if (state.qIndex > 0){ state.qIndex--; renderQuestion(); }
  });

  btnNext.addEventListener('click', ()=>{
    if (state.chapterIndex == null) return;
    const ch = currentChapter();
    if (!ch) return;
    if (state.qIndex < ch.questions.length - 1){
      state.qIndex++; renderQuestion();
    }else{
      // finish chapter -> back to list
      state.chapterIndex = null;
      renderChapters();
    }
  });

  btnBackChapters.addEventListener('click', ()=>{
    state.chapterIndex = null;
    renderChapters();
  });

  // Start
  document.addEventListener('deviceready', renderChapters);
  // also allow running in browser/testing
  if (document.readyState !== 'loading'){
    // If cordova not present, run anyway
    if (!window.cordova) renderChapters();
  }else{
    document.addEventListener('DOMContentLoaded', ()=>{ if (!window.cordova) renderChapters(); });
  }
})();    
