const MONTHS=[
 "January","February","March","April","May","June",
 "July","August","September","October","November","December"
];

window.renderMonthlyTests=async function(){
 return renderMarksForm("monthlyTests","Monthly Test",true);
};

window.renderExamResults=async function(){
 return renderMarksForm("examResults","Term / Annual Exam",false);
};

async function renderMarksForm(store,title,monthly){
 const students=await SchoolDB.all("students");
 const subjects=await SchoolDB.all("subjects");
 const rows=await SchoolDB.all(store);

 return `<div class="two-col">

 <div class="form-card">
 <h2 id="marksFormTitle">${title} Entry</h2>

 <form id="marksForm">
 <input type="hidden" name="id">

 <div class="form-grid">

 ${monthly
 ?SMS.select("Month","month",MONTHS,true)
 :SMS.select("Exam Type","examType",["First Term","Mid Term","Annual"],true)}

 ${SMS.field("Year","year","number",true,new Date().getFullYear())}

 ${SMS.select("Class","class",SCHOOL_CLASSES,true)}

 ${SMS.select("Student Roll No","rollNo",students.map(s=>s.rollNo),true)}

 ${SMS.field("Date","date","date",true,SMS.dateToday())}

 ${SMS.select("Subject","subject",subjects.map(s=>s.subject),true)}

 ${SMS.field("Obtained Marks","obtained","number",true,"","min=0 step=any")}

 ${SMS.field("Total Marks","total","number",true,"","min=1 step=any")}

 </div>

 <div class="form-actions">
 <button class="btn btn-primary">Save Result</button>
 <button type="reset" class="btn btn-light">Clear</button>
 </div>
 </form>
 </div>

 <div class="panel">
 <div class="panel-head">
 <h2>Saved Results</h2>
 <span class="badge">${rows.length} records</span>
 </div>

 <div class="toolbar">
 <input id="marksSearch"
 placeholder="Search student, roll no, class, date, subject, exam">
 </div>

 <div id="marksTable">${marksTable(rows,monthly)}</div>
 </div>

 </div>`;
}

function marksTable(rows,monthly){
 return SMS.table(
  ["Period","Class","Roll No","Date","Subject",
   "Obtained","Total","Percentage","Grade","Actions"],

  rows.map(r=>`<tr data-record-id="${SMS.esc(r.id)}">
   <td>${SMS.esc(r.month||r.examType)} ${SMS.esc(r.year)}</td>
   <td>${SMS.esc(r.class)}</td>
   <td>${SMS.esc(r.rollNo)}</td>
   <td>${SMS.esc(r.date)}</td>
   <td>${SMS.esc(r.subject)}</td>
   <td>${r.obtained}</td>
   <td>${r.total}</td>
   <td>${r.percentage}%</td>
   <td>${SMS.esc(r.grade)}</td>
   <td>${SMS.actions(r.id)}</td>
  </tr>`).join("")
 );
}

window.initExams=function(page){
 const f=SMS.$("#marksForm");
 const store=page==="monthly-tests"?"monthlyTests":"examResults";
 const monthly=page==="monthly-tests";

 const refresh=async q=>{
  const rows=await SchoolDB.all(store);
  const term=(q||"").toLowerCase();

  SMS.$("#marksTable").innerHTML=marksTable(
   rows.filter(r=>JSON.stringify(r).toLowerCase().includes(term)),
   monthly
  );
 };

 f.onsubmit=async e=>{
  e.preventDefault();

  const d=Object.fromEntries(new FormData(f));

  d.obtained=Number(d.obtained);
  d.total=Number(d.total);

  if(d.total<=0||d.obtained<0||d.obtained>d.total){
   SMS.toast("Please check marks. Obtained marks cannot exceed total marks.");
   return;
  }

  d.percentage=Number(
   (d.obtained/d.total*100).toFixed(2)
  );

  d.grade=
   d.percentage>=80?"A+":
   d.percentage>=70?"A":
   d.percentage>=60?"B":
   d.percentage>=50?"C":
   d.percentage>=40?"D":"F";

  await SchoolDB.save(store,d);

  SMS.toast("Result saved / updated");
  SMS.navigate(page);
 };

 f.onreset=()=>{
  setTimeout(()=>{
   f.elements.id.value="";
   f.elements.year.value=new Date().getFullYear();
   f.elements.date.value=SMS.dateToday();

   SMS.$("#marksFormTitle").textContent=
    monthly?"Monthly Test Entry":"Term / Annual Exam Entry";
  },0);
 };

 SMS.$("#marksSearch").oninput=e=>{
  refresh(e.target.value);
 };

 SMS.$("#marksTable").onclick=async e=>{
  const del=e.target.closest("[data-delete]");
  const edit=e.target.closest("[data-edit]");

  if(del&&confirm("Delete this result record?")){
   await SchoolDB.remove(store,del.dataset.delete);
   SMS.toast("Result deleted");
   refresh(SMS.$("#marksSearch").value);
  }

  if(edit){
   const r=await SchoolDB.get(store,edit.dataset.edit);

   Object.entries(r).forEach(([k,v])=>{
    if(f.elements[k])f.elements[k].value=v??"";
   });

   SMS.$("#marksFormTitle").textContent="Update Result";

   f.scrollIntoView({
    behavior:"smooth",block:"start"
   });
  }
 };
};
