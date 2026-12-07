document.addEventListener('DOMContentLoaded', () => {
  const lastPredictionStr = localStorage.getItem('lastPrediction');
  
  if (lastPredictionStr) {
    try {
      const data = JSON.parse(lastPredictionStr);
      
      const compImage = document.getElementById('compImage');
      const compScanId = document.getElementById('compScanId');
      const compActual = document.getElementById('compActual');
      const compPredicted = document.getElementById('compPredicted');
      const compStatus = document.getElementById('compStatus');
      
      if (compImage && data.image) compImage.src = data.image;
      if (compScanId && data.id) compScanId.textContent = data.id.toUpperCase();
      
      if (compActual) {
        compActual.innerHTML = `<span class="badge ${data.actual === 'No Tumor' ? 'badge-notumor' : 'badge-glioma'}">${data.actual}</span>`;
      }
      
      if (compPredicted) {
        compPredicted.innerHTML = `<span class="badge ${data.predicted === 'No Tumor' ? 'badge-notumor' : 'badge-glioma'}">${data.predicted}</span>`;
      }
      
      if (compStatus) {
        if (data.actual === data.predicted) {
          compStatus.textContent = 'Match';
          compStatus.style.color = 'var(--clr-success)';
        } else {
          compStatus.textContent = 'Mismatch';
          compStatus.style.color = 'var(--clr-danger)';
        }
      }
      
    } catch (e) {
      console.error('Error parsing prediction data', e);
    }
  }
});
