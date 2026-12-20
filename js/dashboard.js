/* Advanced school dashboard: attendance, monthly tests and term results. */
(function(){
 const MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
 const esc=v=>SMS.esc(v);
 const num=v=>Number(v)||0;
 const today=()=>SMS.dateToday();
 const yearNow=new Date().getFullYear();
 const pct=(a,b)=>b?Math.round(a/b*100):0;
 const dateIn=(d,from,to)=>!!d&&d>=from&&d<=to;
 const uniq=a=>[...new Set(a.filter(v=>v!==undefined&&v!==null&&String(v)!=="").map(String))].sort();
 function donut(present,absent,leave){
   const total=present+absent+leave, p=total?present/total*100:0, a=total?absent/total*100:0, l=total?leave/total*100:0;
   const r=42,c=2*Math.PI*r, pLen=c*p/100,aLen=c*a/100,lLen=c*l/100;
   return `<div class="dash-donut-wrap"><svg class="dash-donut" viewBox="0 0 120 120" role="img" aria-label="Present ${Math.round(p)} percent, absent ${Math.round(a)} percent, leave ${Math.round(l)} percent"><circle cx="60" cy="60" r="${r}" fill="none" stroke="#e8edf4" stroke-width="15"/><circle cx="60" cy="60" r="${r}" fill="none" stroke="#15966a" stroke-width="15" stroke-dasharray="${pLen} ${c-pLen}" stroke-dashoffset="0" transform="rotate(-90 60 60)"/><circle cx="60" cy="60" r="${r}" fill="none" stroke="#dc5260" stroke-width="15" stroke-dasharray="${aLen} ${c-aLen}" stroke-dashoffset="${-pLen}" transform="rotate(-90 60 60)"/><circle cx="60" cy="60" r="${r}" fill="none" stroke="#e5a52b" stroke-width="15" stroke-dasharray="${lLen} ${c-lLen}" stroke-dashoffset="${-(pLen+aLen)}" transform="rotate(-90 60 60)"/><text x="60" y="57" text-anchor="middle" class="donut-number">${Math.round(p)}%</text><text x="60" y="72" text-anchor="middle" class="donut-caption">Present</text></svg><div class="dash-legend"><span><i class="lg-present"></i>Present <b>${Math.round(p)}%</b></span><span><i class="lg-absent"></i>Absent <b>${Math.round(a)}%</b></span><span><i class="lg-leave"></i>Leave <b>${Math.round(l)}%</b></span></div></div>`;
 }
 function statCards(total,counts){
   return `<div class="dash-stat-grid"><div class="dash-stat"><small>Total</small><strong>${total}</strong><span>Registered</span></div><div class="dash-stat present"><small>Present</small><strong>${counts.Present}</strong><span>Marked present</span></div><div class="dash-stat absent"><small>Absent</small><strong>${counts.Absent}</strong><span>Marked absent</span></div><div class="dash-stat leave"><small>On Leave</small><strong>${counts.Leave}</strong><span>Leave records</span></div></div>`;
 }
 function countStatuses(rows,from,to){
   const activeDates=new Set(rows.filter(r=>dateIn(r.date,from,to)).map(r=>r.date));
   const valid=rows.filter(r=>activeDates.has(r.date));
   return {Present:valid.filter(r=>r.status==="Present").length,Absent:valid.filter(r=>r.status==="Absent").length,Leave:valid.filter(r=>r.status==="Leave"||r.status==="On Leave").length,days:activeDates.size,records:valid.length};
 }
 function barChart(items){
   const max=Math.max(100,...items.map(x=>x.value));
   return `<div class="dash-bars">${items.map(x=>`<div class="dash-bar-col" title="${esc(x.label)}: ${x.value}%"><div class="dash-bar-value">${x.value?x.value+"%":"—"}</div><div class="dash-bar-track"><div class="dash-bar-fill" style="height:${Math.max(0,x.value)/max*100}%"></div></div><small>${esc(x.label)}</small></div>`).join("")}</div>`;
 }
 function average(rows){return rows.length?Number((rows.reduce((s,r)=>s+num(r.percentage),0)/rows.length).toFixed(1)):0;}
 window.renderDashboard=async function(){
   const [teachers,students,ta,sa,tests,exams]=await Promise.all(["teachers","students","teacherAttendance","studentAttendance","monthlyTests","examResults"].map(s=>SchoolDB.all(s)));
   const fromDefault=`${yearNow}-01-01`,toDefault=today();
   const years=uniq([...tests,...exams].map(r=>r.year)).sort((a,b)=>b-a);
   const classes=uniq([...students,...tests,...exams].map(r=>r.class));
   const studentOptions=students.map(s=>({roll:String(s.rollNo??""),name:String(s.name??""),cls:String(s.class??"")}));
   const yearOptions=uniq([String(yearNow),...years]).sort((a,b)=>b-a);
   const classOptions=classes;
   const studentSelect=(id)=>`<select id="${id}"><option value="">All Students</option>${studentOptions.map(s=>`<option value="${esc(s.roll)}">${esc(s.name)} (${esc(s.roll)})</option>`).join("")}</select>`;
   const classSelect=id=>`<select id="${id}"><option value="">All Classes</option>${classOptions.map(c=>`<option>${esc(c)}</option>`).join("")}</select>`;
   const yearSelect=id=>`<select id="${id}"><option value="">All Years</option>${yearOptions.map(y=>`<option ${String(y)===String(yearNow)?"selected":""}>${esc(y)}</option>`).join("")}</select>`;
   return `<div class="dash-intro"><div><h2>School Performance Dashboard</h2><p>Attendance, monthly tests and examination performance at a glance.</p></div><span class="dash-live">Live database summary</span></div>
   <section class="dash-section"><div class="dash-section-head"><div><h2>Teachers Attendance</h2><p>Choose a date range to review teacher attendance.</p></div><div class="dash-date-filter"><label>From Date<input id="teacherFrom" type="date" value="${fromDefault}"></label><label>To Date<input id="teacherTo" type="date" value="${toDefault}"></label></div></div><div id="teacherAttendanceSummary"></div><div class="dash-chart-panel"><h3>Teachers Attendance Percentage</h3><div id="teacherDonut"></div><p class="dash-holiday-note">Dates with no teacher attendance entries are excluded as holidays.</p></div></section>
   <section class="dash-section"><div class="dash-section-head"><div><h2>Students Attendance</h2><p>Attendance totals and percentages for the selected period.</p></div><div class="dash-date-filter"><label>From Date<input id="studentFrom" type="date" value="${fromDefault}"></label><label>To Date<input id="studentTo" type="date" value="${toDefault}"></label></div></div><div id="studentAttendanceSummary"></div><div class="dash-chart-panel"><h3>Students Attendance Percentage</h3><div id="studentDonut"></div><p class="dash-holiday-note">Dates with no student attendance entries are excluded as holidays.</p></div></section>
   <section class="dash-section"><div class="dash-section-head"><div><h2>12-Month Monthly Test Comparison</h2><p>Compare average marks percentage across all months.</p></div><div class="dash-filters">${yearSelect("monthlyYear")}${classSelect("monthlyClass")}${studentSelect("monthlyStudent")}</div></div><div id="monthlyChart"></div><div id="monthlyDetails"></div></section>
   <section class="dash-section"><div class="dash-section-head"><div><h2>Term & Annual Examination Comparison</h2><p>Compare First Term, Mid Term and Annual results.</p></div><div class="dash-filters">${yearSelect("examYear")}${classSelect("examClass")}${studentSelect("examStudent")}</div></div><div id="examChart"></div><div id="examDetails"></div></section>
   <div class="dash-footnote">Charts are calculated from saved records in this school's database. Use the filters to view class-wise or individual student performance.</div>`;
 };
 window.initDashboard=async function(){
   const [teachers,students,ta,sa,tests,exams]=await Promise.all(["teachers","students","teacherAttendance","studentAttendance","monthlyTests","examResults"].map(s=>SchoolDB.all(s)));
   function drawAttendance(kind){
     const isTeacher=kind==="teacher",from=SMS.$("#"+kind+"From").value,to=SMS.$("#"+kind+"To").value;
     const records=countStatuses(isTeacher?ta:sa,from,to),people=isTeacher?teachers:students;
     const counts={Present:records.Present,Absent:records.Absent,Leave:records.Leave};
     SMS.$("#"+kind+"AttendanceSummary").innerHTML=statCards(people.length,counts)+`<div class="dash-period-note">${records.days} working/marked day(s) · ${records.records} attendance entries counted</div>`;
     SMS.$("#"+kind+"Donut").innerHTML=donut(counts.Present,counts.Absent,counts.Leave);
   }
   function filtered(rows,prefix){
     const year=SMS.$("#"+prefix+"Year").value,cls=SMS.$("#"+prefix+"Class").value,roll=SMS.$("#"+prefix+"Student").value;
     return rows.filter(r=>(!year||String(r.year)===year)&&(!cls||String(r.class)===cls)&&(!roll||String(r.rollNo)===String(roll)));
   }
   function drawMonthly(){
     const rows=filtered(tests,"monthly"),items=MONTHS.map(m=>({label:m.slice(0,3),value:average(rows.filter(r=>r.month===m))}));
     SMS.$("#monthlyChart").innerHTML=barChart(items);
     const rowsForTable=MONTHS.map(m=>{const a=rows.filter(r=>r.month===m);return `<tr><td>${m}</td><td>${a.length}</td><td>${average(a)}%</td></tr>`}).join("");
     SMS.$("#monthlyDetails").innerHTML=SMS.table(["Month","Test Entries","Average Percentage"],rowsForTable);
   }
   function drawExams(){
     const rows=filtered(exams,"exam"),types=["First Term","Mid Term","Annual"],items=types.map(t=>({label:t,value:average(rows.filter(r=>r.examType===t))}));
     SMS.$("#examChart").innerHTML=barChart(items);
     const body=types.map(t=>{const a=rows.filter(r=>r.examType===t);return `<tr><td>${t}</td><td>${a.length}</td><td>${average(a)}%</td></tr>`}).join("");
     SMS.$("#examDetails").innerHTML=SMS.table(["Examination","Result Entries","Average Percentage"],body);
   }
   ["teacher","student"].forEach(k=>{SMS.$("#"+k+"From").addEventListener("change",()=>drawAttendance(k));SMS.$("#"+k+"To").addEventListener("change",()=>drawAttendance(k));drawAttendance(k);});
   ["monthly","exam"].forEach(p=>["Year","Class","Student"].forEach(s=>SMS.$("#"+p+s).addEventListener("change",p==="monthly"?drawMonthly:drawExams)));
   drawMonthly();drawExams();
 };
})();
