// Contact page specific JavaScript

// Submit contact form
function submitContactForm(event) {
    event.preventDefault();
    
    const contactData = {
        name: document.getElementById('contactName').value.trim(),
        email: document.getElementById('contactEmail').value.trim(),
        phone: document.getElementById('contactPhone').value.trim(),
        subject: document.getElementById('contactSubject').value,
        message: document.getElementById('contactMessage').value.trim()
    };

    // Basic validation
    if (!contactData.name || !contactData.email || !contactData.phone || !contactData.message) {
        showMessage('Please fill in all required fields', 'error');
        return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(contactData.email)) {
        showMessage('Please enter a valid email address', 'error');
        return;
    }

    // Phone validation (basic)
    const phoneRegex = /^[\d\s\-\+\(\)]+$/;
    if (!phoneRegex.test(contactData.phone) || contactData.phone.replace(/\D/g, '').length < 10) {
        showMessage('Please enter a valid phone number', 'error');
        return;
    }

    // Show loading state
    const submitButton = event.target.querySelector('button[type="submit"]');
    const originalText = submitButton.textContent;
    submitButton.textContent = 'Sending...';
    submitButton.disabled = true;

    // Submit to server
    fetch('/api/contact', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(contactData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.contact) {
            showMessage('Your message has been sent successfully! We\'ll get back to you soon.', 'success');
            document.getElementById('contactForm').reset();
            
            // Track the event (for analytics)
            if (typeof gtag !== 'undefined') {
                gtag('event', 'contact_form_submit', {
                    'event_category': 'Contact',
                    'event_label': contactData.subject
                });
            }
        } else {
            showMessage(data.message || 'Failed to send message. Please try again.', 'error');
        }
    })
    .catch(error => {
        console.error('Contact form error:', error);
        showMessage('Network error. Please check your connection and try again.', 'error');
    })
    .finally(() => {
        // Reset button state
        submitButton.textContent = originalText;
        submitButton.disabled = false;
    });
}

// Show message to user
function showMessage(message, type) {
    const successDiv = document.getElementById('successMessage');
    const errorDiv = document.getElementById('errorMessage');
    
    // Hide both messages first
    successDiv.style.display = 'none';
    errorDiv.style.display = 'none';
    
    // Show appropriate message
    if (type === 'success') {
        successDiv.textContent = message;
        successDiv.style.display = 'block';
        
        // Auto-hide success message after 5 seconds
        setTimeout(() => {
            successDiv.style.display = 'none';
        }, 5000);
    } else {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        
        // Auto-hide error message after 8 seconds
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 8000);
    }

    // Scroll to top of form to show message
    document.querySelector('.contact-form-section').scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start' 
    });
}

// Form validation enhancements
function enhanceContactForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    // Add input validation feedback
    const inputs = form.querySelectorAll('input, textarea, select');
    inputs.forEach(input => {
        // Add blur event for validation
        input.addEventListener('blur', function() {
            validateField(this);
        });

        // Add input event for real-time feedback
        input.addEventListener('input', function() {
            if (this.classList.contains('error')) {
                validateField(this);
            }
        });
    });

    // Add character counter for message
    const messageTextarea = document.getElementById('contactMessage');
    if (messageTextarea) {
        const maxLength = 1000;
        const counter = document.createElement('div');
        counter.style.cssText = 'text-align: right; color: #666; font-size: 0.9rem; margin-top: 0.5rem;';
        counter.textContent = `0 / ${maxLength} characters`;
        messageTextarea.parentNode.appendChild(counter);

        messageTextarea.addEventListener('input', function() {
            const length = this.value.length;
            counter.textContent = `${length} / ${maxLength} characters`;
            
            if (length > maxLength) {
                this.value = this.value.substring(0, maxLength);
                counter.style.color = '#dc3545';
            } else if (length > maxLength * 0.9) {
                counter.style.color = '#ffc107';
            } else {
                counter.style.color = '#666';
            }
        });

        messageTextarea.setAttribute('maxlength', maxLength);
    }
}

// Validate individual field
function validateField(field) {
    let isValid = true;
    let errorMessage = '';

    // Remove existing error styling
    field.classList.remove('error');
    
    // Remove existing error message
    const existingError = field.parentNode.querySelector('.field-error');
    if (existingError) {
        existingError.remove();
    }

    // Validation rules
    switch (field.id) {
        case 'contactName':
            if (!field.value.trim()) {
                isValid = false;
                errorMessage = 'Name is required';
            } else if (field.value.trim().length < 2) {
                isValid = false;
                errorMessage = 'Name must be at least 2 characters';
            }
            break;

        case 'contactEmail':
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!field.value.trim()) {
                isValid = false;
                errorMessage = 'Email is required';
            } else if (!emailRegex.test(field.value.trim())) {
                isValid = false;
                errorMessage = 'Please enter a valid email address';
            }
            break;

        case 'contactPhone':
            const phoneRegex = /^[\d\s\-\+\(\)]+$/;
            if (!field.value.trim()) {
                isValid = false;
                errorMessage = 'Phone number is required';
            } else if (!phoneRegex.test(field.value.trim())) {
                isValid = false;
                errorMessage = 'Please enter a valid phone number';
            } else if (field.value.replace(/\D/g, '').length < 10) {
                isValid = false;
                errorMessage = 'Phone number must be at least 10 digits';
            }
            break;

        case 'contactMessage':
            if (!field.value.trim()) {
                isValid = false;
                errorMessage = 'Message is required';
            } else if (field.value.trim().length < 10) {
                isValid = false;
                errorMessage = 'Message must be at least 10 characters';
            }
            break;
    }

    // Show error if invalid
    if (!isValid) {
        field.classList.add('error');
        field.style.borderColor = '#dc3545';
        
        const errorElement = document.createElement('div');
        errorElement.className = 'field-error';
        errorElement.style.cssText = 'color: #dc3545; font-size: 0.9rem; margin-top: 0.25rem;';
        errorElement.textContent = errorMessage;
        
        field.parentNode.appendChild(errorElement);
    } else {
        field.style.borderColor = '#28a745';
    }

    return isValid;
}

// Add CSS for error states
const contactStyles = document.createElement('style');
contactStyles.textContent = `
    .contact-form-section input.error,
    .contact-form-section textarea.error,
    .contact-form-section select.error {
        border-color: #dc3545 !important;
        box-shadow: 0 0 0 0.2rem rgba(220, 53, 69, 0.25);
    }
    
    .contact-form-section input:focus,
    .contact-form-section textarea:focus,
    .contact-form-section select:focus {
        outline: none;
        border-color: #667eea;
        box-shadow: 0 0 0 0.2rem rgba(102, 126, 234, 0.25);
    }
    
    .contact-form-section input:focus.error,
    .contact-form-section textarea:focus.error,
    .contact-form-section select:focus.error {
        border-color: #dc3545;
        box-shadow: 0 0 0 0.2rem rgba(220, 53, 69, 0.25);
    }
`;
document.head.appendChild(contactStyles);

// Initialize contact page
document.addEventListener('DOMContentLoaded', function() {
    enhanceContactForm();
    
    // Auto-focus on first field
    const firstName = document.getElementById('contactName');
    if (firstName) {
        setTimeout(() => firstName.focus(), 500);
    }
});

// Add keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl/Cmd + Enter to submit form
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const form = document.getElementById('contactForm');
        if (form) {
            const submitEvent = new Event('submit', { cancelable: true });
            form.dispatchEvent(submitEvent);
        }
    }
});

// Track form interactions for analytics
function trackFormInteraction(action) {
    if (typeof gtag !== 'undefined') {
        gtag('event', 'contact_form_interaction', {
            'event_category': 'Contact',
            'event_label': action
        });
    }
}

// Add tracking to form fields
document.addEventListener('DOMContentLoaded', function() {
    const inputs = document.querySelectorAll('#contactForm input, #contactForm textarea, #contactForm select');
    inputs.forEach(input => {
        input.addEventListener('focus', function() {
            trackFormInteraction('field_focus_' + this.id);
        });
    });
});