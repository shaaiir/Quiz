const socket = io();

document.getElementById("nextQ").onclick = () => {
  const pass = document.getElementById("adminPass").value.trim();
  if (!pass) {
    alert("Enter admin password");
    return;
  }
  socket.emit("startNextQuestion", pass);
};

socket.on("errorMsg", msg => {
  alert(`Error: ${msg}`);
});
