"use strict";
const Fishing=(()=>{
  const limit=6,cost=3,tradeLimit=2;
  const empty=()=>({caught:0,trades:[]});
  const basket=s=>s.caught-cost*s.trades.length;
  function restore(saved,hallIds){
    if(!saved||!Number.isInteger(saved.caught)||!Array.isArray(saved.trades))return empty();
    const caught=Math.max(0,Math.min(limit,saved.caught)),trades=[],used=new Set();
    for(const pair of saved.trades.slice(0,Math.floor(caught/cost))){
      if(!Array.isArray(pair)||pair.length!==2||pair[0]===pair[1]||pair.some(id=>!hallIds.includes(id)||used.has(id)))break;
      trades.push(pair);pair.forEach(id=>used.add(id));
    }
    return {caught,trades};
  }
  function cast(state,random=Math.random){
    if(state.caught>=limit)return {state,hooked:0,kept:0};
    const roll=random(),hooked=roll<.002?3:roll<.052?1:0,kept=Math.min(hooked,limit-state.caught);
    return {state:kept?{...state,caught:state.caught+kept}:state,hooked,kept};
  }
  function tradeReason(state,missing){
    if(state.trades.length>=tradeLimit)return "本局的兩次兌換都完成了。";
    if(missing.length<2)return "未取得的科館徽章不足兩枚，魚會留在魚簍裡。";
    if(basket(state)<cost)return "再帶 "+(cost-basket(state))+" 隻魚來，就能換兩枚徽章。";
    return "";
  }
  function trade(state,missing,random=Math.random){
    if(tradeReason(state,missing))return state;
    const pool=missing.slice(),pick=()=>pool.splice(Math.floor(random()*pool.length),1)[0];
    return {...state,trades:[...state.trades,[pick(),pick()]]};
  }
  return {limit,cost,tradeLimit,empty,restore,basket,cast,tradeReason,trade};
})();
