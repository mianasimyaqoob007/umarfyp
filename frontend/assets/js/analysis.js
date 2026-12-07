/* ═══════════════════════════════════════════
   analysis.js — Image Analysis Page Logic
   Simulates CNN prediction based on dropdown
═══════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {
  const mriUpload = document.getElementById('mriUpload');
  const analyzeBtn = document.getElementById('analyzeBtn');
  const previewImg = document.getElementById('previewImage');
  const analysisStatus = document.getElementById('analysisStatus');
  const actualLabelContainer = document.getElementById('actualLabelContainer');
  let selectedFile = null;

  function updatePreview(event) {
    const file = event.target.files[0];
    if (file) {
      selectedFile = file;
      const reader = new FileReader();
      reader.onload = function(e) {
        previewImg.src = e.target.result;
        analysisStatus.textContent = 'Ready for analysis...';
        actualLabelContainer.style.display = 'none'; // hide actual label since it's an uploaded image
      }
      reader.readAsDataURL(file);
    }
  }

  mriUpload?.addEventListener('change', updatePreview);

  analyzeBtn?.addEventListener('click', async () => {
    if (!selectedFile) {
      alert("Please upload an image first.");
      return;
    }
    
    analyzeBtn.disabled = true;
    analysisStatus.textContent = 'Analyzing with CNN... (Please wait)';
    
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await fetch('/upload-image', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error('Server returned an error');
      }

      const data = await response.json();
      
      const predicted = data.predicted_label;
      // Convert backend labels "no tumor", "glioma" to Title Case for UI consistency
      const titleCasePredicted = predicted === 'no tumor' ? 'No Tumor' : predicted.charAt(0).toUpperCase() + predicted.slice(1);
      
      const resultData = {
        id: 'UPLOADED_IMG',
        predicted: titleCasePredicted,
        confidence: data.confidence.toFixed(1),
        actual: 'Unknown',
        image: previewImg.src
      };
      
      localStorage.setItem('lastPrediction', JSON.stringify(resultData));
      
      analysisStatus.textContent = 'Analysis complete. Open Results Page to view.';
      showToast('Analysis Complete', 'success');
    } catch (error) {
      console.error(error);
      analysisStatus.textContent = 'Error: Could not connect to backend model. Is Flask running?';
      showToast('Error connecting to backend', 'error');
    } finally {
      analyzeBtn.disabled = false;
    }
  });
});

