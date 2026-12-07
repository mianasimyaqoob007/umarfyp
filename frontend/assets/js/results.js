document.addEventListener('DOMContentLoaded', () => {
  const lastPredictionStr = localStorage.getItem('lastPrediction');
  
  if (lastPredictionStr) {
    try {
      const data = JSON.parse(lastPredictionStr);
      
      const resImage = document.getElementById('resImage');
      const resId = document.getElementById('resId');
      const resPredicted = document.getElementById('resPredicted');
      const resActual = document.getElementById('resActual');
      const resConfidence = document.getElementById('resConfidence');
      
      if (resImage && data.image) resImage.src = data.image;
      if (resId && data.id) resId.textContent = data.id.toUpperCase();
      
      if (resPredicted) {
        resPredicted.textContent = data.predicted;
        resPredicted.style.color = data.predicted === 'No Tumor' ? 'var(--clr-notumor)' : 'var(--clr-glioma)';
      }
      
      if (resActual) {
        resActual.innerHTML = `<span class="badge ${data.actual === 'No Tumor' ? 'badge-notumor' : 'badge-glioma'}">${data.actual}</span>`;
      }
      
      if (resConfidence) {
        resConfidence.textContent = data.confidence + '%';
      }
      
    } catch (e) {
      console.error('Error parsing prediction data', e);
    }
  }
});
