// Tools Functionality

document.addEventListener('DOMContentLoaded', () => {
    setupTools();
});

function setupTools() {
    const toolButtons = document.querySelectorAll('.tool-btn');
    const modal = document.getElementById('tool-modal');
    const closeModal = document.querySelector('.close-modal');

    toolButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const tool = btn.dataset.tool;
            if (currentDocumentId) {
                openTool(tool);
            } else {
                showNotification('Please select a document first', 'error');
            }
        });
    });

    closeModal.addEventListener('click', () => {
        modal.classList.remove('active');
    });

    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
}

async function openTool(tool) {
    const modal = document.getElementById('tool-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');

    modalTitle.textContent = getToolName(tool);
    modalBody.innerHTML = '<div class="loading"></div> Loading...';
    modal.classList.add('active');

    try {
        let result;
        
        switch (tool) {
            case 'summary':
                result = await window.api.generateSummary(currentDocumentId, 'medium', 'document');
                modalBody.innerHTML = `<div class="summary-content">${formatMessage(result.summary)}</div>`;
                break;
                
            case 'flashcards':
                result = await window.api.generateFlashcards(currentDocumentId);
                modalBody.innerHTML = renderFlashcards(result.flashcards);
                break;
                
            case 'quiz':
                result = await window.api.generateQuiz(currentDocumentId, 'multiple_choice', 10);
                modalBody.innerHTML = renderQuiz(result.quiz);
                break;
                
            case 'faq':
                result = await window.api.generateFAQ(currentDocumentId);
                modalBody.innerHTML = renderFAQ(result.faq);
                break;
                
            case 'glossary':
                result = await window.api.generateGlossary(currentDocumentId);
                modalBody.innerHTML = renderGlossary(result.glossary);
                break;
                
            case 'mindmap':
                result = await window.api.generateMindmap(currentDocumentId);
                modalBody.innerHTML = renderMindmap(result.mindmap);
                break;
                
            case 'timeline':
                result = await window.api.generateTimeline(currentDocumentId);
                modalBody.innerHTML = renderTimeline(result.timeline);
                break;
                
            case 'readability':
                result = await window.api.analyzeReadability(currentDocumentId);
                modalBody.innerHTML = renderReadability(result.readability);
                break;
                
            default:
                modalBody.innerHTML = '<p>Tool not implemented yet</p>';
        }
    } catch (error) {
        console.error('Tool error:', error);
        modalBody.innerHTML = `<p class="error">Error: ${error.message}</p>`;
    }
}

function getToolName(tool) {
    const names = {
        'summary': 'Document Summary',
        'flashcards': 'Flashcards',
        'quiz': 'Quiz',
        'faq': 'FAQ',
        'glossary': 'Glossary',
        'mindmap': 'Mindmap',
        'timeline': 'Timeline',
        'readability': 'Readability Analysis'
    };
    return names[tool] || tool;
}

function renderFlashcards(flashcards) {
    if (!flashcards || flashcards.length === 0) {
        return '<p>No flashcards generated</p>';
    }

    return `
        <div class="flashcards-container">
            ${flashcards.map((card, idx) => `
                <div class="flashcard" data-index="${idx}">
                    <div class="flashcard-front">
                        <h4>${card.front || 'Question'}</h4>
                    </div>
                    <div class="flashcard-back" style="display: none;">
                        <h4>Answer</h4>
                        <p>${card.back || 'Answer'}</p>
                    </div>
                </div>
            `).join('')}
        </div>
        <style>
            .flashcards-container { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 1rem; }
            .flashcard { padding: 1.5rem; background: var(--bg-tertiary); border: 1px solid var(--border-color); border-radius: 6px; cursor: pointer; min-height: 200px; }
            .flashcard:hover { border-color: var(--accent-blue); }
        </style>
    `;
}

function renderQuiz(quiz) {
    return '<p>Quiz rendering coming soon...</p>';
}

function renderFAQ(faq) {
    if (!faq || faq.length === 0) {
        return '<p>No FAQ generated</p>';
    }

    return `
        <div class="faq-container">
            ${faq.map(item => `
                <div class="faq-item">
                    <h4>Q: ${item.question || 'Question'}</h4>
                    <p>A: ${item.answer || 'Answer'}</p>
                </div>
            `).join('')}
        </div>
    `;
}

function renderGlossary(glossary) {
    if (!glossary || glossary.length === 0) {
        return '<p>No glossary generated</p>';
    }

    return `
        <div class="glossary-container">
            ${glossary.map(item => `
                <div class="glossary-item">
                    <h4>${item.term || 'Term'}</h4>
                    <p>${item.definition || 'Definition'}</p>
                </div>
            `).join('')}
        </div>
    `;
}

function renderMindmap(mindmap) {
    return '<p>Mindmap visualization coming soon...</p>';
}

function renderTimeline(timeline) {
    return '<p>Timeline visualization coming soon...</p>';
}

function renderReadability(readability) {
    return `
        <div class="readability-container">
            <div class="readability-item">
                <strong>Flesch Reading Ease:</strong> ${readability.flesch_reading_ease || 'N/A'}
            </div>
            <div class="readability-item">
                <strong>Flesch-Kincaid Grade:</strong> ${readability.flesch_kincaid_grade || 'N/A'}
            </div>
            <div class="readability-item">
                <strong>LIX Score:</strong> ${readability.lix_score || 'N/A'}
            </div>
            <div class="readability-item">
                <strong>CEFR Level:</strong> ${readability.cefr_level || 'N/A'}
            </div>
        </div>
    `;
}

function formatMessage(content) {
    return content
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`(.*?)`/g, '<code>$1</code>')
        .replace(/\n/g, '<br>');
}

