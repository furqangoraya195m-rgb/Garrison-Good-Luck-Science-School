(function(){
 const pages={
dashboard:{title:"Dashboard",render:renderDashboard,init:()=>initDashboard()},
 teachers:{title:"Teacher Hiring",render:renderTeachers,init:()=>initTeachers()},
 students:{title:"Student Admission / Update",render:renderStudents,init:()=>initStudents()},
 subjects:{title:"Add Subjects",render:renderSubjects,init:()=>initAcademics("subjects")},
 planner:{title:"Lesson Planner",render:renderPlanner,init:()=>initAcademics("planner")},
 "teacher-attendance":{title:"Teachers Attendance",render:()=>renderAttendance("teacher-attendance"),init:()=>initAttendance("teacher-attendance")},
 "student-attendance":{title:"Students Attendance",render:()=>renderAttendance("student-attendance"),init:()=>initAttendance("student-attendance")},
 "monthly-tests":{title:"Monthly Tests",render:renderMonthlyTests,init:()=>initExams("monthly-tests")},
 "exam-results":{title:"Term / Annual Results",render:renderExamResults,init:()=>initExams("exam-results")},
 reports:{title:"Attendance Reports",render:renderReports,init:initReports},
 "result-cards":{title:"Result Cards",render:renderResultCards,init:initResultCards}
 };
 async function navigate(name){const page=pages[name]||pages.dashboard;document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===name));SMS.$("#pageTitle").textContent=page.title;SMS.$("#pageContent").innerHTML=await page.render();if(page.init)await page.init();history.replaceState(null,"","#"+name);document.querySelector(".sidebar").classList.remove("open");}
 SMS.navigate=navigate;
 document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
 SMS.$("#menuToggle").onclick=()=>SMS.$("#sidebar").classList.toggle("open");
 SMS.$("#backupBtn").onclick=async()=>{const data=await SchoolDB.exportAll(),blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="school-management-backup-"+SMS.dateToday()+".json";a.click();URL.revokeObjectURL(url);SMS.toast("Backup exported");};
 const uploadBtn=SMS.$("#cloudUploadBtn");
 const downloadBtn=SMS.$("#cloudDownloadBtn");
 if(uploadBtn) uploadBtn.onclick=async()=>{
  if(!confirm("Upload local school records to Google Sheets?"))return;
  uploadBtn.disabled=true;
  try{const n=await SchoolCloudSync.uploadAll();SMS.toast("Upload requests sent. Records submitted: "+n+". Google Sheet/Apps Script Executions mein verify karein.");}
  catch(err){SMS.toast("Upload failed: "+err.message);}
  finally{uploadBtn.disabled=false;}
 };
 if(downloadBtn) downloadBtn.onclick=async()=>{
  if(!confirm("Download Google Sheets records into this device? Matching IDs may be updated."))return;
  downloadBtn.disabled=true;
  try{const n=await SchoolCloudSync.downloadAll();SMS.toast("Download complete. Records received: "+n);await navigate(location.hash.slice(1)||"dashboard");}
  catch(err){SMS.toast("Download failed: "+err.message);}
  finally{downloadBtn.disabled=false;}
 };
 SMS.$("#restoreInput").onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(confirm("Import backup? Existing records with matching IDs will be updated.")){await SchoolDB.importAll(data);SMS.toast("Backup imported");navigate("dashboard");}}catch(err){SMS.toast("Invalid backup file");}e.target.value="";};
 SchoolDB.ready().then(()=>{SMS.$("#dbStatus").textContent="Offline database ready";navigate(location.hash.slice(1)||"dashboard");}).catch(err=>{SMS.$("#dbStatus").textContent="Database error";SMS.toast(err.message);});
})();
