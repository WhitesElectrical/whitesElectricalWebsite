// --- Global Constants ---
const quoteForm = document.getElementById('quote-form');
let currentStep = 1;
const totalSteps = 3;

// Prevents the page from jumping to the form when it first loads or resets
let isInitialLoad = true;

// --- Quote Form Logic ---
if (quoteForm) {
    const nextBtn = document.getElementById('next-btn');
    const prevBtn = document.getElementById('prev-btn');
    const submitBtn = document.getElementById('submit-btn');
    const steps = document.querySelectorAll('.step');
    const serviceTypeSelect = document.getElementById('service-type');

    const cctvOptions = document.getElementById('cctv-options');
    const electricalOptions = document.getElementById('electrical-options');
    const housingQuestion = document.getElementById('housing-question');

    function updateFormVisibility() {
        // 1. Show/hide steps
        steps.forEach(step => {
            step.classList.add('d-none');
            if (parseInt(step.dataset.step) === currentStep) {
                step.classList.remove('d-none');
            }
        });

        // 2. Manage Navigation Buttons
        prevBtn.classList.toggle('d-none', currentStep === 1);
        nextBtn.classList.toggle('d-none', currentStep === totalSteps);
        submitBtn.classList.toggle('d-none', currentStep !== totalSteps);

        // 3. Update Service-Specific Questions on Step 2
        if (currentStep === 2 || currentStep === 1) {
            const serviceType = serviceTypeSelect.value;

            cctvOptions.classList.add('d-none');
            electricalOptions.classList.add('d-none');
            housingQuestion.classList.add('d-none');

            document.querySelectorAll('#cctv-options input').forEach(el => { el.required = false; el.disabled = true; });
            document.querySelectorAll('#electrical-options input').forEach(el => { el.required = false; el.disabled = true; });
            document.getElementById('house-size').required = false;
            document.getElementById('house-size').disabled = true;

            if (currentStep === 2 && serviceType === 'cctv') {
                cctvOptions.classList.remove('d-none');
                document.querySelectorAll('#cctv-options input').forEach(el => { el.required = true; el.disabled = false; });
            } else if (currentStep === 2 && serviceType === 'electrical') {
                electricalOptions.classList.remove('d-none');
                document.querySelectorAll('#electrical-options input').forEach(el => { el.required = true; el.disabled = false; });
            }

            if (currentStep === 2 && (serviceType === 'cctv' || serviceType === 'electrical' || serviceType === 'commercial' || serviceType === 'ev')) {
                housingQuestion.classList.remove('d-none');
                document.getElementById('house-size').required = true;
                document.getElementById('house-size').disabled = false;
            }
        }

        // Only scroll to the form if it's NOT the initial load/reset
        if (!isInitialLoad) {
            quoteForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
            isInitialLoad = false;
        }
    }

    updateFormVisibility();
    const request = new URLSearchParams(location.search);
    const service = request.get("service");
    if (service && Array.from(serviceTypeSelect.options).some(opt=>opt.value===service)) {
        serviceTypeSelect.value=service;
        if(service==="electrical" && request.get("scope")==="eicr")document.getElementById("extra-0").checked=true;
        if(location.hash==="#quote")window.addEventListener("load",()=>document.getElementById("quote").scrollIntoView({behavior:"instant"}),{once:true});
    }

    document.addEventListener('click',event=>{
        const link=event.target.closest('[data-enquiry]');
        if(!link||sending) return;
        const value=link.dataset.enquiry;
        if(!Array.from(serviceTypeSelect.options).some(option=>option.value===value)) return;
        quoteForm.classList.remove('was-validated');
        document.getElementById('quote-message').classList.add('d-none');
        serviceTypeSelect.value=value;
        quoteForm.classList.remove('was-validated');
        currentStep=1;
        isInitialLoad=true;
        updateFormVisibility();
    });

    // --- Step Navigation Logic ---
    nextBtn.addEventListener('click', () => {
        const currentStepElement = document.querySelector(`.step-${currentStep}`);
        const inputs = currentStepElement.querySelectorAll('[required]');

        let isValid = true;
        inputs.forEach(input => {
            if (!input.checkValidity()) {if(isValid)input.focus();isValid=false;}
        });

        if (isValid) {
            quoteForm.classList.remove('was-validated');
            const noScope = ['maintenance','other','network'].includes(serviceTypeSelect.value);
            currentStep = currentStep === 1 && noScope ? 3 : currentStep + 1;
            updateFormVisibility();
        } else {
            quoteForm.classList.add('was-validated');
        }
    });

    prevBtn.addEventListener('click', () => {
        quoteForm.classList.remove('was-validated');
        const noScope = ['maintenance','other','network'].includes(serviceTypeSelect.value);
        currentStep = currentStep === 3 && noScope ? 1 : currentStep - 1;
        updateFormVisibility();
    });

    serviceTypeSelect.addEventListener('change', () => {
        if (currentStep === 2) updateFormVisibility();
    });

    let sending=false;
    function feedback(text,ok){
        message.textContent=text;
        message.classList.toggle('text-success',ok);
        message.classList.toggle('text-danger',!ok);
        message.classList.remove('d-none');
        message.focus({preventScroll:true});
        message.scrollIntoView({block:'center'});
    }
    const message = document.getElementById('quote-message');
    quoteForm.addEventListener('input',()=>message.classList.add('d-none'));
    quoteForm.addEventListener('submit',async event=>{
        event.preventDefault();
        if(sending||quoteForm.elements.botcheck.checked)return;
        if(currentStep!==totalSteps){nextBtn.click();return;}
        const details=document.getElementById('details');
        details.setCustomValidity(details.value.trim()?'':'Please provide project details.');
        if(!quoteForm.checkValidity()){
            quoteForm.classList.add('was-validated');
            quoteForm.querySelector(':invalid')?.focus();
            return;
        }
        quoteForm.classList.remove('was-validated');
        const data=new FormData(quoteForm);
        data.set('subject','Whites enquiry – '+serviceTypeSelect.selectedOptions[0].textContent);
        data.set('service-type',serviceTypeSelect.selectedOptions[0].textContent);
        const property=document.getElementById('house-size');
        if(!property.disabled)data.set('house-size',property.selectedOptions[0].textContent);
        const original=submitBtn.textContent;
        const controller=new AbortController();
        const timeout=setTimeout(()=>controller.abort(),20000);
        sending=true;
        submitBtn.disabled=prevBtn.disabled=true;
        quoteForm.inert=true;
        submitBtn.textContent='Sending…';
        try{
            const response=await fetch(quoteForm.action,{method:'POST',body:JSON.stringify(Object.fromEntries(data)),signal:controller.signal,headers:{'Content-Type':'application/json',Accept:'application/json'}});
            if(!response.ok || (await response.json()).success!==true)throw Error('Unconfirmed');
            document.dispatchEvent(new CustomEvent('whites-quote-sent',{detail:serviceTypeSelect.value}));
            quoteForm.reset();
            currentStep=1;
            isInitialLoad=true;
            updateFormVisibility();
            feedback('Thanks for your enquiry. We’ll be in touch to discuss the work.',true);
        }catch{
            feedback('We couldn’t confirm delivery. Your details are still below. Please try again or call 07882 326246.',false);
        }finally{
            clearTimeout(timeout);
            quoteForm.inert=false;
            submitBtn.textContent=original;
            sending=false;
            submitBtn.disabled=prevBtn.disabled=false;
        }
    });
    document.getElementById('details').addEventListener('input',e=>e.target.setCustomValidity(''));
}
if(quoteForm && 'IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
        document.body.classList.toggle('quote-visible',entry.isIntersecting);
    }).observe(quoteForm);
}
