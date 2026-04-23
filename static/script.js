document.addEventListener('DOMContentLoaded', () => {
    const form               = document.getElementById('recommendation-form');
    const resultsContainer   = document.getElementById('results-container');
    const recommendationsDiv = document.getElementById('recommendations');
    const loadingDiv         = document.getElementById('loading');
    const errorDiv           = document.getElementById('error-message');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        resultsContainer.classList.remove('hidden');
        loadingDiv.classList.remove('hidden');
        errorDiv.classList.add('hidden');
        recommendationsDiv.innerHTML = '';

        const formData = new FormData(form);
        const candidateData = {
            qualification:      formData.get('education'),
            skills:             formData.get('skills'),
            sector_interested:  formData.get('sector_interests'),
            location_interested:formData.get('location')
        };

        try {
            const response = await fetch('/recommend', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(candidateData),
            });

            if (!response.ok) throw new Error('Something went wrong with the request.');

            const recommendations = await response.json();
            loadingDiv.classList.add('hidden');
            displayRecommendations(recommendations);

        } catch (error) {
            loadingDiv.classList.add('hidden');
            errorDiv.textContent = `Error: ${error.message}`;
            errorDiv.classList.remove('hidden');
        }
    });

    function displayRecommendations(recs) {
        if (!recs || recs.length === 0) {
            recommendationsDiv.innerHTML =
                '<p style="text-align:center;">No matching internships found. Please try different criteria.</p>';
            return;
        }

        recs.forEach((rec, index) => {
            const stipendText = (rec.stipend !== null && !isNaN(rec.stipend))
                ? `₹${new Intl.NumberFormat('en-IN').format(rec.stipend)} /month`
                : 'Not Disclosed';

            const title        = rec.title        || 'No Title';
            const company      = rec.company_name || 'No Company Name';
            const location     = rec.location     || 'N/A';
            const internship_id= rec.internship_id|| 'N/A';
            const sector       = rec.sector       || 'N/A';
            const applyUrl     = rec.apply_url    || '#';
            const applySource  = rec.apply_source || 'Apply Now';

            const card = document.createElement('div');
            card.className = 'recommendation-card';
            card.style.animationDelay = `${index * 0.12}s`;

            card.innerHTML = `
                <div class="card-header">
                    <div class="card-badge">Match #${index + 1}</div>
                    <h3>${title}</h3>
                    <p class="company">🏢 ${company}</p>
                </div>
                <div class="card-details">
                    <p>🆔 <strong>ID:</strong> ${internship_id}</p>
                    <p>📂 <strong>Sector:</strong> ${sector}</p>
                    <p>📍 <strong>Location:</strong> ${location}</p>
                    <p class="card-stipend">💰 ${stipendText}</p>
                </div>
                <div class="card-apply">
                    <span class="apply-source">🔗 via ${applySource}</span>
                    <a href="${applyUrl}" target="_blank" rel="noopener noreferrer" class="apply-btn">
                        Apply Now ➜
                    </a>
                </div>
            `;

            recommendationsDiv.appendChild(card);
        });
    }
});
