#!/bin/bash
# ringtest.sh : does the landing ring show where the stork will land, and does the guide point to the place chosen? Desktop and phone.
ROOT=$(cd "${REPO:-$(dirname "$0")/../../..}" && pwd); WORK=${WORK:-$ROOT/shots}
V=$(cd "$(dirname "$0")/../view" && pwd); mkdir -p "$WORK/t"
A='(()=>{const w=window.__world,P=w.player,U=w.ui;document.querySelector("#fly").click();P.cut=1;P.s.p.set(-14,13,125);P.s.yaw=.1;P.s.v=11;P.s.state="fly";for(let i=0;i<400&&!P.near;i++)P.update(1/60);P.cut=1;for(let i=0;i<25;i++){P.update(1/60);w.mark(1/30)}U.aim=U.constructor.places.find(p=>p[0]==="WHAT");U.update(.6);w.frame(1/60);w.n=0;w.frame(1/60);U.update(.1);const R=w.scene.children.find(o=>o.renderOrder===5),q=R.position.clone().project(w.cam);return JSON.stringify([P.near,P.held,document.querySelector("#aim").textContent,R.visible,R.material.opacity,R.scale.x,q.x,q.y,q.z])})()'
PORT=5194 THEN="${A/WHAT/mausoleum}" timeout 200 node "$V/title.mjs" "$WORK/t/rd" 1280 760 en 1 & PORT=5196 TOUCH=1 THEN="${A/WHAT/tower}" timeout 200 node "$V/title.mjs" "$WORK/t/rp" 390 844 fr 1 & wait
