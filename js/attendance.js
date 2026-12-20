window.renderAttendance=async function(kind){
 const teacher=kind==="teacher-attendance";
 const store=teacher?"teacherAttendance":"studentAttendance";
 const people=await SchoolDB.all(teacher?"teachers":"students");
 const records=await SchoolDB.all(store);
 const classes=teacher?[]:SCHOOL_CLASSES;

 return `<div class="panel">
 <div class="panel-head">
 <h2>${teacher?"Teacher":"Student"} Attendance</h2>
 <span class="muted">Mark, edit, delete and search attendance</span>
 </div>

 <div class="toolbar">
 <div class="field">
 <label>Date</label>
 <input id="attDate" type="date" value="${SMS.dateToday()}">
 </div>
 ${teacher?"":`<div class="field">
 <label>Class</label>
 <select id="attClass">
 <option value="">All classes</option>
 ${classes.map(c=>`<option>${c}</option>`).join("")}
 </select>
 </div>`}
 <button class="btn btn-light" id="loadAttendance" type="button">Load Register</button>
 </div>

 <form id="attendanceForm">
 <div id="attendanceRows">${attendanceRows(people,teacher,records,SMS.dateToday())}</div>
 <div class="form-actions">
 <button class="btn btn-primary">Save Attendance</button>
 </div>
 </form>

 <div class="section-title">Saved attendance records</div>
 <div class="toolbar">
 <input id="attendanceSearch" placeholder="Search date, name, class, status or note">
 </div>
 <div id="attendanceTable">${attendanceTable(records)}</div>
 </div>`;
};

function attendanceRows(people,teacher,records=[],date=""){
 const byPerson=new Map(
  records.filter(r=>r.date===date).map(r=>[String(r.personId),r])
 );

 return people.map(p=>{
  const old=byPerson.get(String(p.id));
  const status=old?.status||"Present";

  return `<div class="attendance-row"
   data-person="${SMS.esc(p.id)}"
   data-name="${SMS.esc(p.name)}"
   data-class="${SMS.esc(p.class||"")}"
   data-record-id="${SMS.esc(old?.id||"")}">

   <strong>${SMS.esc(p.name)}</strong>
   <span class="muted">
   ${teacher?"Teacher":`Class ${SMS.esc(p.class)} · Roll ${SMS.esc(p.rollNo)}`}
   </span>

   <div class="check-row">
   <label><input type="radio" name="status-${SMS.esc(p.id)}"
   value="Present" ${status==="Present"?"checked":""}> Present</label>

   <label><input type="radio" name="status-${SMS.esc(p.id)}"
   value="Absent" ${status==="Absent"?"checked":""}> Absent</label>

   <label><input type="radio" name="status-${SMS.esc(p.id)}"
   value="Leave" ${status==="Leave"||status==="On Leave"?"checked":""}> Leave</label>
   </div>

   <input class="note-input" placeholder="Note (optional)"
   value="${SMS.esc(old?.note||"")}">
   </div>`;
 }).join("")||`<div class="empty">No ${teacher?"teachers":"students"} registered yet.</div>`;
}

function attendanceTable(rows){
 return SMS.table(
  ["Date","Name","Class","Status","Note","Actions"],
  rows.slice().sort((a,b)=>(b.date||"").localeCompare(a.date||""))
  .map(r=>`<tr data-record-id="${SMS.esc(r.id)}">
   <td>${SMS.esc(r.date)}</td>
   <td>${SMS.esc(r.personName)}</td>
   <td>${SMS.esc(r.class||"—")}</td>
   <td><span class="badge ${String(r.status||"").toLowerCase()}">${SMS.esc(r.status)}</span></td>
   <td>${SMS.esc(r.note)}</td>
   <td>${SMS.actions(r.id)}</td>
  </tr>`).join("")
 );
}

window.initAttendance=function(kind){
 const teacher=kind==="teacher-attendance";
 const store=teacher?"teacherAttendance":"studentAttendance";

 const refreshTable=async q=>{
  const all=await SchoolDB.all(store);
  const term=(q||"").toLowerCase();
  SMS.$("#attendanceTable").innerHTML=attendanceTable(
   all.filter(r=>JSON.stringify(r).toLowerCase().includes(term))
  );
 };

 SMS.$("#loadAttendance").onclick=async()=>{
  const people=await SchoolDB.all(teacher?"teachers":"students");
  const records=await SchoolDB.all(store);
  const cls=SMS.$("#attClass")?.value||"";
  const date=SMS.$("#attDate").value;

  SMS.$("#attendanceRows").innerHTML=attendanceRows(
   people.filter(p=>!cls||p.class===cls),
   teacher,records,date
  );
 };

 SMS.$("#attDate").onchange=()=>SMS.$("#loadAttendance").click();

 SMS.$("#attendanceForm").onsubmit=async e=>{
  e.preventDefault();

  const date=SMS.$("#attDate").value;
  const all=await SchoolDB.all(store);
  const rows=[...document.querySelectorAll(".attendance-row")];

  for(const row of rows){
   const personId=row.dataset.person;

   const old=all.find(r=>
    String(r.personId)===String(personId)&&r.date===date
   );

   const status=row.querySelector(
    "input[type=radio]:checked"
   )?.value||"Present";

   await SchoolDB.save(store,{
    ...(old||{}),
    id:old?.id||row.dataset.recordId||undefined,
    personId,
    personName:row.dataset.name,
    class:row.dataset.class,
    date,
    status,
    note:row.querySelector(".note-input").value
   });
  }

  SMS.toast("Attendance saved / updated");
  SMS.navigate(kind);
 };

 SMS.$("#attendanceSearch").oninput=e=>{
  refreshTable(e.target.value);
 };

 SMS.$("#attendanceTable").onclick=async e=>{
  const del=e.target.closest("[data-delete]");
  const edit=e.target.closest("[data-edit]");

  if(del&&confirm("Delete this attendance record?")){
   await SchoolDB.remove(store,del.dataset.delete);
   SMS.toast("Attendance record deleted");
   refreshTable(SMS.$("#attendanceSearch").value);
  }

  if(edit){
   const r=await SchoolDB.get(store,edit.dataset.edit);

   SMS.$("#attDate").value=r.date;

   const people=await SchoolDB.all(
    teacher?"teachers":"students"
   );

   const records=await SchoolDB.all(store);
   const cls=SMS.$("#attClass")?.value||"";

   SMS.$("#attendanceRows").innerHTML=attendanceRows(
    people.filter(p=>!cls||p.class===cls),
    teacher,records,r.date
   );

   SMS.$("#attendanceRows").scrollIntoView({
    behavior:"smooth",block:"start"
   });

   SMS.toast("Record loaded. Edit status/note and click Save Attendance.");
  }
 };
};
