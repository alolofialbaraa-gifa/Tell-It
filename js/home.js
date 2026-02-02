document.addEventListener("DOMContentLoaded", function () {
  // Create floating bubbles for welcome card
  const bubblesContainer = document.querySelector(
    ".welcome-card .floating-bubbles"
  );
  for (let i = 0; i < 10; i++) {
    const bubble = document.createElement("div");
    bubble.classList.add("bubble");

    const size = Math.random() * 40 + 10;
    const posX = Math.random() * 100;
    const posY = Math.random() * 100;
    const delay = Math.random() * 5;
    const duration = Math.random() * 15 + 5;

    bubble.style.width = `${size}px`;
    bubble.style.height = `${size}px`;
    bubble.style.left = `${posX}%`;
    bubble.style.top = `${posY}%`;
    bubble.style.animationDelay = `${delay}s`;
    bubble.style.animationDuration = `${duration}s`;

    bubblesContainer.appendChild(bubble);
  }

  // Add hover effect to stat cards
  const statCards = document.querySelectorAll(".stat-card");
  statCards.forEach((card) => {
    card.addEventListener("mouseenter", () => {
      const icon = card.querySelector("i");
      icon.style.transform = "scale(1.2)";
      icon.style.transition = "all 0.3s";
    });

    card.addEventListener("mouseleave", () => {
      const icon = card.querySelector("i");
      icon.style.transform = "scale(1)";
    });
  });
});

