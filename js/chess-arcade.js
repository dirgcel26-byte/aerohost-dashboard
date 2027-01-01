(function(){
  "use strict";
  const $ = (selector, root=document) => root.querySelector(selector);
  const boardEl = $("#chess-board");
  if (!boardEl || typeof Chess !== "function") {
    if ($("#chess-status")) $("#chess-status").textContent = "Chess engine could not load. Check your internet connection and refresh.";
    return;
  }
  let game = new Chess();
  let selected = null;
  let legalTargets = [];
  let lastMove = null;
  let annotations = [];
  let replayIndex = null;
  let pendingPromotion = null;
  let rightDragStart = null;
  let rightDragEnd = null;
  let autoReplay = null;
  const glyph = {wk:"♔",wq:"♕",wr:"♖",wb:"♗",wn:"♘",wp:"♙",bk:"♚",bq:"♛",br:"♜",bb:"♝",bn:"♞",bp:"♟"};
  const files = "abcdefgh";
  const allSquares = [];
  for (let rank=8;rank>=1;rank--) for (const file of files) allSquares.push(file+rank);

  function positionGame(){
    if (replayIndex === null) return game;
    const view = new Chess();
    const history = game.history({verbose:true});
    history.slice(0,replayIndex).forEach(m=>view.move({from:m.from,to:m.to,promotion:m.promotion}));
    return view;
  }
  function getHistory(){ return game.history({verbose:true}); }
  function isLive(){ return replayIndex === null || replayIndex === getHistory().length; }
  function render(){
    const view = positionGame();
    const history = getHistory();
    const last = view.history({verbose:true}).slice(-1)[0];
    const legal = isLive() && !game.game_over() ? game.moves({verbose:true}) : [];
    legalTargets = selected ? legal.filter(m=>m.from===selected).map(m=>m.to) : [];
    boardEl.innerHTML = "";
    allSquares.forEach((square,index)=>{
      const piece = view.get(square);
      const btn = document.createElement("button");
      const light = ((files.indexOf(square[0]) + Number(square[1])) % 2) === 1;
      btn.type = "button";
      btn.className = "chess-square "+(light?"light":"dark");
      btn.dataset.square = square;
      btn.setAttribute("aria-label", square+(piece?" "+(piece.color==="w"?"white ":"black ")+piece.type:" empty"));
      if (last && (square===last.from || square===last.to)) btn.classList.add("last-move");
      if (selected===square) btn.classList.add("selected");
      const target = legal.find(m=>m.to===square && m.from===selected);
      if (target) btn.classList.add(view.get(square)?"legal-capture":"legal-target");
      if (piece){
        const span=document.createElement("span");
        span.className="piece "+(piece.color==="w"?"white-piece":"black-piece");
        span.textContent=glyph[piece.color+piece.type];
        btn.appendChild(span);
      }
      if (index%8===0){const coord=document.createElement("span");coord.className="coord rank-coord";coord.textContent=square[1];btn.appendChild(coord);}
      if (index>=56){const coord=document.createElement("span");coord.className="coord file-coord";coord.textContent=square[0];btn.appendChild(coord);}
      boardEl.appendChild(btn);
    });
    renderArrows();
    renderStatus(view);
    renderMoves(history);
    $("#move-count").textContent=history.length+" plies";
    $("#undo-button").disabled=history.length===0 || replayIndex!==null;
    $("#replay-start").disabled=history.length===0;
    $("#replay-back").disabled=history.length===0 || (replayIndex===null?history.length:replayIndex)===0;
    $("#replay-next").disabled=history.length===0 || (replayIndex===null?history.length:replayIndex)>=history.length;
    $("#replay-end").disabled=history.length===0 || replayIndex===null;
    $("#replay-label").textContent=replayIndex===null?"Live game":("Replay · "+replayIndex+" of "+history.length+" moves");
    $("#white-player").classList.toggle("active-player",view.turn()==="w"&&!view.game_over());
    $("#black-player").classList.toggle("active-player",view.turn()==="b"&&!view.game_over());
    $("#white-turn").textContent=view.turn()==="w"&&!view.game_over()?"YOUR TURN":"";
    $("#black-turn").textContent=view.turn()==="b"&&!view.game_over()?"YOUR TURN":"";
  }
  function renderStatus(view){
    let message;
    if(replayIndex!==null) message="Replay position · "+(replayIndex===0?"Starting position":replayIndex+" half-moves");
    else if(game.in_checkmate()) message="Checkmate · "+(game.turn()==="w"?"Black":"White")+" wins!";
    else if(game.in_stalemate()) message="Draw · Stalemate";
    else if(game.in_draw()) message="Draw · Game drawn";
    else message=(game.turn()==="w"?"White":"Black")+" to move"+(game.in_check()?" · Check!":"");
    $("#chess-status").textContent=message;
  }
  function renderMoves(history){
    const list=$("#move-list"); list.innerHTML="";
    if(!history.length){list.innerHTML='<p class="move-empty">Your moves will appear here.</p>';return;}
    for(let i=0;i<history.length;i+=2){
      const row=document.createElement("div");row.className="move-pair";
      const number=document.createElement("span");number.className="move-number";number.textContent=(Math.floor(i/2)+1)+".";
      row.appendChild(number);
      [history[i],history[i+1]].forEach((move,side)=>{
        const cell=document.createElement("button");cell.className="move-cell";cell.textContent=move?move.san:"";
        if(move && replayIndex!==null && (i+side+1)===replayIndex)cell.classList.add("current");
        if(move)cell.addEventListener("click",()=>{stopAutoReplay();replayIndex=i+side+1;selected=null;render();});
        row.appendChild(cell);
      });
      list.appendChild(row);
    }
    list.scrollTop=list.scrollHeight;
  }
  function renderArrows(){
    const group=$("#arrow-drawings");group.innerHTML="";
    annotations.forEach(a=>{
      const x1=(files.indexOf(a.from[0])+.5)*100,y1=(8-Number(a.from[1])+.5)*100;
      const x2=(files.indexOf(a.to[0])+.5)*100,y2=(8-Number(a.to[1])+.5)*100;
      const line=document.createElementNS("http://www.w3.org/2000/svg","line");
      line.setAttribute("x1",x1);line.setAttribute("y1",y1);line.setAttribute("x2",x2);line.setAttribute("y2",y2);
      group.appendChild(line);
    });
  }
  function clearSelection(){selected=null;legalTargets=[];}
  function chooseSquare(square){
    if(!isLive()||game.game_over()||pendingPromotion)return;
    const piece=game.get(square);
    if(selected){
      const candidates=game.moves({square:selected,verbose:true}).filter(m=>m.to===square);
      if(candidates.length){
        if(candidates.some(m=>m.flags.includes("p"))){showPromotion(selected,square);return;}
        makeMove(selected,square);
        return;
      }
    }
    if(piece&&piece.color===game.turn()){
      selected=square;
      render();
    }else{
      clearSelection();render();
    }
  }
  function makeMove(from,to,promotion){
    const move=game.move({from,to,promotion:promotion||"q"});
    if(!move)return;
    if(window.AeroHostArcadeAchievements)window.AeroHostArcadeAchievements.record("chess-move");
    if(window.AeroHostArcadeAudio){const sound=game.in_checkmate()?"chess-win":move.flags.includes("k")||move.flags.includes("q")?"chess-castle":move.promotion?"chess-promote":move.captured?"chess-capture":game.in_check()?"chess-check":"chess-move";window.AeroHostArcadeAudio.play(sound);}
    lastMove={from,to};clearSelection();annotations=[];$("#hint-message").textContent="Move played. Keep thinking about your next position.";
    replayIndex=null;render();
  }
  function showPromotion(from,to){
    pendingPromotion={from,to};
    const color=game.turn();
    const choices=$("#promotion-choices");choices.innerHTML="";
    ["q","r","b","n"].forEach(type=>{
      const btn=document.createElement("button");btn.type="button";btn.textContent=glyph[color+type];btn.setAttribute("aria-label","Promote to "+({q:"queen",r:"rook",b:"bishop",n:"knight"})[type]);
      btn.addEventListener("click",()=>{const p=pendingPromotion;pendingPromotion=null;$("#promotion-backdrop").hidden=true;makeMove(p.from,p.to,type);});
      choices.appendChild(btn);
    });
    $("#promotion-backdrop").hidden=false;
  }
  function stopAutoReplay(){if(autoReplay){clearInterval(autoReplay);autoReplay=null;}}
  function setReplay(index){stopAutoReplay();const max=getHistory().length;replayIndex=Math.max(0,Math.min(max,index));clearSelection();annotations=[];render();}
  function giveHint(){
    if(replayIndex!==null){$("#hint-message").textContent="Return to the latest position to get a hint.";return;}
    if(game.game_over()){$("#hint-message").textContent="The game is over. Start a new game to keep playing.";return;}
    const moves=game.moves({verbose:true});
    if(!moves.length)return;
    let best=moves[0],bestScore=-999;
    moves.forEach(move=>{
      let score=0;
      if(move.captured)score+=({p:1,n:3,b:3,r:5,q:9,k:20})[move.captured]||0;
      if(move.flags.includes("c"))score+=0.15;
      const toFile=files.indexOf(move.to[0]),toRank=Number(move.to[1]);
      if(toFile>=2&&toFile<=5&&toRank>=3&&toRank<=6)score+=0.35;
      const moving=game.get(move.from);
      if(moving&&["n","b"].includes(moving.type)&&((game.turn()==="w"&&move.from[1]==="1")||(game.turn()==="b"&&move.from[1]==="8")))score+=0.2;
      game.move({from:move.from,to:move.to,promotion:move.promotion||"q"});
      if(game.in_check())score+=0.5;
      game.undo();
      if(score>bestScore){bestScore=score;best=move;}
    });
    annotations=[{from:best.from,to:best.to}];renderArrows();
    $("#hint-message").textContent="Try "+best.from+" → "+best.to+". This is a simple positional suggestion, not a full chess-engine calculation.";
  }
  let pieceDrag = null;
  let dragGhost = null;
  let suppressNextBoardClick = false;
  function startPieceDrag(event){
    if(event.button!==0 || !isLive() || game.game_over() || pendingPromotion)return;
    const square=event.target.closest(".chess-square");
    if(!square)return;
    const from=square.dataset.square;
    const piece=game.get(from);
    if(!piece || piece.color!==game.turn())return;
    pieceDrag={from};
    square.classList.add("drag-origin");
    dragGhost=document.createElement("div");
    dragGhost.className="drag-piece-ghost "+(piece.color==="w"?"white-piece":"black-piece");
    dragGhost.textContent=glyph[piece.color+piece.type];
    Object.assign(dragGhost.style,{
      position:"fixed",zIndex:"2147483647",display:"grid",placeItems:"center",
      width:"76px",height:"76px",fontSize:"70px",lineHeight:"1",
      pointerEvents:"none",userSelect:"none",visibility:"visible",opacity:"1",
      transform:"translate(-50%,-58%)",left:event.clientX+"px",top:event.clientY+"px",
      color:piece.color==="w"?"#fffdf7":"#171717",
      WebkitTextStroke:piece.color==="w"?"1.5px #493725":"1px #fff",
      textShadow:piece.color==="w"?"0 2px 2px #493725":"0 1px 2px #fff",
      filter:"drop-shadow(0 4px 3px #0008)"
    });
    document.body.appendChild(dragGhost);
    event.preventDefault();
  }
  function movePieceDrag(event){
    if(!pieceDrag || !dragGhost)return;
    dragGhost.style.left=event.clientX+"px";
    dragGhost.style.top=event.clientY+"px";
    dragGhost.style.display="grid";
    dragGhost.style.visibility="visible";
  }
  function finishPieceDrag(event){
    if(!pieceDrag)return;
    const from=pieceDrag.from;
    const origin=boardEl.querySelector('[data-square="'+from+'"]');
    if(origin)origin.classList.remove("drag-origin");
    if(dragGhost){dragGhost.remove();dragGhost=null;}
    const rect=boardEl.getBoundingClientRect();
    const inside=event.clientX>=rect.left && event.clientX<rect.right &&
      event.clientY>=rect.top && event.clientY<rect.bottom;
    let to=null;
    if(inside){
      const col=Math.max(0,Math.min(7,Math.floor((event.clientX-rect.left)/rect.width*8)));
      const row=Math.max(0,Math.min(7,Math.floor((event.clientY-rect.top)/rect.height*8)));
      to=files[col]+(8-row);
    }
    pieceDrag=null;
    if(to && to!==from){
      annotations=[];
      selected=from;
      chooseSquare(to);
      renderArrows();
      suppressNextBoardClick=true;
      setTimeout(()=>{suppressNextBoardClick=false;},0);
    }
  }
  function cancelPieceDrag(){
    if(pieceDrag){
      const origin=boardEl.querySelector('[data-square="'+pieceDrag.from+'"]');
      if(origin)origin.classList.remove("drag-origin");
    }
    pieceDrag=null;
    if(dragGhost){dragGhost.remove();dragGhost=null;}
  }
  // Use standard mouse events for desktop dragging; these are more consistently
  // delivered by browsers than pointer events on dynamically-rendered board buttons.
  boardEl.addEventListener("mousedown",startPieceDrag);
  document.addEventListener("mousemove",movePieceDrag);
  document.addEventListener("mouseup",finishPieceDrag);
  window.addEventListener("blur",cancelPieceDrag);
  boardEl.addEventListener("click",event=>{
    if(suppressNextBoardClick){suppressNextBoardClick=false;return;}
    if(event.button===2)return;
    const square=event.target.closest(".chess-square");
    if(annotations.length){annotations=[];renderArrows();}
    if(square)chooseSquare(square.dataset.square);
  });
  boardEl.addEventListener("contextmenu",event=>event.preventDefault());
  boardEl.addEventListener("mousedown",event=>{
    if(event.button!==2)return;
    event.preventDefault();
    const square=event.target.closest(".chess-square");
    if(square){rightDragStart=square.dataset.square;rightDragEnd=rightDragStart;}
  });
  boardEl.addEventListener("mousemove",event=>{
    if(!rightDragStart)return;
    const square=event.target.closest(".chess-square");
    if(square)rightDragEnd=square.dataset.square;
  });
  document.addEventListener("mouseup",event=>{
    if(event.button!==2||!rightDragStart)return;
    const square=document.elementFromPoint(event.clientX,event.clientY)?.closest(".chess-square");
    if(square)rightDragEnd=square.dataset.square;
    if(rightDragEnd&&rightDragEnd!==rightDragStart){
      const exists=annotations.some(a=>a.from===rightDragStart&&a.to===rightDragEnd);
      annotations=exists?annotations.filter(a=>!(a.from===rightDragStart&&a.to===rightDragEnd)):[...annotations,{from:rightDragStart,to:rightDragEnd}];
    }else if(rightDragEnd===rightDragStart){
      annotations=annotations.filter(a=>a.from!==rightDragStart&&a.to!==rightDragStart);
    }
    rightDragStart=null;rightDragEnd=null;renderArrows();
  });
  $("#undo-button").addEventListener("click",()=>{if(replayIndex!==null)return;game.undo();clearSelection();annotations=[];$("#hint-message").textContent="Last move undone.";render();});
  $("#new-game-button").addEventListener("click",()=>{
    if(getHistory().length&&!confirm("Start a new game? The current move history will be cleared."))return;
    stopAutoReplay();game.reset();replayIndex=null;clearSelection();annotations=[];pendingPromotion=null;$("#promotion-backdrop").hidden=true;$("#hint-message").textContent="New game ready. White moves first.";render();
  });
  $("#hint-button").addEventListener("click",giveHint);
  $("#clear-arrows").addEventListener("click",()=>{annotations=[];renderArrows();});
  $("#replay-start").addEventListener("click",()=>setReplay(0));
  $("#replay-back").addEventListener("click",()=>setReplay((replayIndex===null?getHistory().length:replayIndex)-1));
  $("#replay-next").addEventListener("click",()=>setReplay((replayIndex===null?getHistory().length:replayIndex)+1));
  $("#replay-end").addEventListener("click",()=>setReplay(getHistory().length));
  render();
})();