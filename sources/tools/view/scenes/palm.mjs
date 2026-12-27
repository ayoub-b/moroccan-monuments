// palms; env V=near,trunk,top,mid,far,wide
const q='?shot&only=site,plants&q=high&cam=0,2,0&to=1,1,0&t=.05&hour='+(process.env.HR||9.5);
const C={ near:[-72,1.7,52,-79,4.5,56,60], trunk:[-76.6,2.2,54,-79,2.6,56,50], top:[-75.5,4.5,53.2,-79,6.6,56,46], mid:[-62,1.7,40,-79,5.5,56,40], far:[-30,6,20,-79,4,88,34], wide:[-55,1.7,130,-79,6,90,50] };
export default (process.env.V||'near,trunk,top,mid').split(',').map(k=>({q,W:760,H:620,cols:2,n:1,step:`(w)=>{ look(${C[k].join()}); }`}));
