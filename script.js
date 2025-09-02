// User login/signup
document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("authForm")) {
      document.getElementById("authForm").addEventListener("submit", (e) => {
        e.preventDefault();
        let username = document.getElementById("username").value.trim();
        let password = document.getElementById("password").value.trim();
  
        let users = JSON.parse(localStorage.getItem("users")) || {};
  
        if (!users[username]) {
          users[username] = { password, credits: 1, skills: [] };
        }
  
        if (users[username].password !== password) {
          alert("Wrong password!");
          return;
        }
  
        localStorage.setItem("users", JSON.stringify(users));
        localStorage.setItem("currentUser", username);
        window.location.href = "dashboard.html";
      });
    }
  
    // Dashboard logic
    if (document.getElementById("welcomeUser")) {
      let username = localStorage.getItem("currentUser");
      if (!username) window.location.href = "index.html";
  
      let users = JSON.parse(localStorage.getItem("users")) || {};
      let currentUser = users[username];
  
      document.getElementById("welcomeUser").innerText = "Hello, " + username;
      document.getElementById("creditBalance").innerText = currentUser.credits;
  
      // Teach skill form
      document.getElementById("teachForm").addEventListener("submit", (e) => {
        e.preventDefault();
        let skill = document.getElementById("teachSkill").value.trim();
        if (skill) {
          currentUser.skills.push(skill);
          users[username] = currentUser;
          localStorage.setItem("users", JSON.stringify(users));
          alert("Skill added to your profile!");
          document.getElementById("teachSkill").value = "";
        }
      });
  
      // Learn skill form
      document.getElementById("learnForm").addEventListener("submit", (e) => {
        e.preventDefault();
        if (currentUser.credits <= 0) {
          alert("You need credits to request a skill. Teach to earn!");
          return;
        }
  
        let skill = document.getElementById("learnSkill").value.trim();
        if (skill) {
          let requests = JSON.parse(localStorage.getItem("requests")) || [];
          requests.push({ user: username, skill });
          currentUser.credits -= 1;
          users[username] = currentUser;
  
          localStorage.setItem("users", JSON.stringify(users));
          localStorage.setItem("requests", JSON.stringify(requests));
  
          document.getElementById("creditBalance").innerText = currentUser.credits;
          renderRequests();
          document.getElementById("learnSkill").value = "";
        }
      });
  
      // Render requests
      function renderRequests() {
        let requests = JSON.parse(localStorage.getItem("requests")) || [];
        let table = document.getElementById("requestsTable");
        table.innerHTML = "";
  
        requests.forEach((r, index) => {
          let row = `<tr>
            <td>${r.user}</td>
            <td>${r.skill}</td>
            <td>
              ${r.user !== username ? `<button class="acceptBtn" onclick="acceptRequest(${index})">Accept</button>` : "—"}
            </td>
          </tr>`;
          table.innerHTML += row;
        });
      }
      renderRequests();
    }
  });
  
  // Accept request
  function acceptRequest(index) {
    let username = localStorage.getItem("currentUser");
    let users = JSON.parse(localStorage.getItem("users")) || {};
    let requests = JSON.parse(localStorage.getItem("requests")) || [];
  
    let currentUser = users[username];
    let request = requests[index];
  
    if (request.user === username) {
      alert("You cannot accept your own request.");
      return;
    }
  
    currentUser.credits += 1;
    users[username] = currentUser;
    requests.splice(index, 1);
  
    localStorage.setItem("users", JSON.stringify(users));
    localStorage.setItem("requests", JSON.stringify(requests));
  
    document.getElementById("creditBalance").innerText = currentUser.credits;
    location.reload();
  }
  
  // Logout
  function logout() {
    localStorage.removeItem("currentUser");
    window.location.href = "index.html";
  }
  