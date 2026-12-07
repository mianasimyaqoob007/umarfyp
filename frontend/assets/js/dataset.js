document.addEventListener('DOMContentLoaded', () => {
  const datasetGrid = document.getElementById('datasetGrid');
  if (!datasetGrid) return;

  const dataset = [
    { id: 'MRI-001', label: 'Glioma', image: 'assets/images/mri-001.jpg' },
    { id: 'MRI-002', label: 'No Tumor', image: 'assets/images/mri-002.jpg' },
    { id: 'MRI-003', label: 'Meningioma', image: 'assets/images/mri-003.jpg' },
    { id: 'MRI-004', label: 'No Tumor', image: 'assets/images/mri-004.jpg' },
    { id: 'MRI-005', label: 'Pituitary', image: 'assets/images/mri-005.jpg' },
    { id: 'MRI-006', label: 'No Tumor', image: 'assets/images/mri-006.jpg' },
    { id: 'MRI-007', label: 'Glioma', image: 'assets/images/mri-007.jpg' },
    { id: 'MRI-008', label: 'No Tumor', image: 'assets/images/mri-008.jpg' }
  ];

  datasetGrid.innerHTML = dataset.map(item => `
    <article class="dataset-card fade-in">
      <img src="${item.image}" alt="${item.id}">
      <div class="dataset-card-info" style="display:flex; justify-content:space-between; align-items:center;">
        <h3 style="font-size:.9rem; font-weight:700;">${item.id}</h3>
        <span class="badge ${item.label === 'No Tumor' ? 'badge-notumor' : 'badge-glioma'}">${item.label}</span>
      </div>
    </article>
  `).join('');
});
