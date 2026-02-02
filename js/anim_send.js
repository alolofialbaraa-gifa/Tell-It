document.addEventListener('DOMContentLoaded', function() {
    // Form submission
  
    
    function createHearts() {
        // Clear previous hearts
        heartsContainer.innerHTML = '';
        
        // Create new hearts
        for (let i = 0; i < 15; i++) {
            const heart = document.createElement('div');
            heart.classList.add('heart');
            heart.innerHTML = '<i class="fas fa-heart"></i>';
            
            const left = Math.random() * 100;
            const delay = Math.random() * 3;
            const duration = Math.random() * 3 + 2;
            
            heart.style.left = `${left}%`;
            heart.style.animationDelay = `${delay}s`;
            heart.style.animationDuration = `${duration}s`;
            
            heartsContainer.appendChild(heart);
        }
    }
    createHearts();
});