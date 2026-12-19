(function(){
 const pages={
 dashboard:{title:"Dashboard",render:renderDashboard},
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
 SMS.$("#restoreInput").onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(confirm("Import backup? Existing records with matching IDs will be updated.")){await SchoolDB.importAll(data);SMS.toast("Backup imported");navigate("dashboard");}}catch(err){SMS.toast("Invalid backup file");}e.target.value="";};
 SchoolDB.ready().then(()=>{SMS.$("#dbStatus").textContent="Offline database ready";navigate(location.hash.slice(1)||"dashboard");}).catch(err=>{SMS.$("#dbStatus").textContent="Database error";SMS.toast(err.message);});
})();