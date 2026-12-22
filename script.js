const SUPABASE_URL = "TU_SUPABASE_URL";
const SUPABASE_PUBLISHABLE_KEY = "TU_SUPABASE_PUBLISHABLE_KEY";
const SUPABASE_TABLE = "contactos";

const AIRTABLE_BASE_ID = "TU_AIRTABLE_BASE_ID";
const AIRTABLE_TABLE_NAME = "TU_AIRTABLE_TABLE_NAME";
const AIRTABLE_PAT = "TU_AIRTABLE_PAT";
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function setFieldError(input, errorEl, message) {
  errorEl.textContent = message;
  if (message) {
    input.classList.add("is-invalid");
    input.setAttribute("aria-invalid", "true");
  } else {
    input.classList.remove("is-invalid");
    input.removeAttribute("aria-invalid");
  }
}

function showSuccessMessage(resultBox, subtitle, nombres, correo, edad) {
  resultBox.innerHTML = "";
  resultBox.classList.remove("is-error");

  const heading = document.createElement("h2");
  heading.textContent = "✓ ¡Guardado correctamente!";

  const summary = document.createElement("p");
  summary.className = "result-subtitle";
  summary.textContent = subtitle;

  const list = document.createElement("ul");
  const items = [
    ["Nombres", nombres],
    ["Correo", correo],
    ["Edad", `${edad} años`],
  ];

  for (const [label, value] of items) {
    const li = document.createElement("li");
    const strong = document.createElement("strong");
    strong.textContent = `${label}: `;
    li.appendChild(strong);
    li.appendChild(document.createTextNode(value));
    list.appendChild(li);
  }

  resultBox.appendChild(heading);
  resultBox.appendChild(summary);
  resultBox.appendChild(list);
  resultBox.hidden = false;
  resultBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function showErrorMessage(resultBox, message) {
  resultBox.innerHTML = "";
  resultBox.classList.add("is-error");

  const heading = document.createElement("h2");
  heading.textContent = "No se pudo enviar el mensaje";

  const paragraph = document.createElement("p");
  paragraph.textContent = message;

  resultBox.appendChild(heading);
  resultBox.appendChild(paragraph);
  resultBox.hidden = false;
}

function setupContactForm(config) {
  const form = document.getElementById(config.formId);
  const nombresInput = document.getElementById(config.nombresId);
  const correoInput = document.getElementById(config.correoId);
  const edadInput = document.getElementById(config.edadId);
  const submitBtn = document.getElementById(config.submitBtnId);
  const resultBox = document.getElementById(config.resultBoxId);

  const errorElements = {
    nombres: document.getElementById(config.errorNombresId),
    correo: document.getElementById(config.errorCorreoId),
    edad: document.getElementById(config.errorEdadId),
  };

  let preserveFeedbackOnReset = false;

  function validateNombres() {
    const value = nombresInput.value.trim();
    if (!value) {
      setFieldError(nombresInput, errorElements.nombres, "Por favor, ingresa tus nombres.");
      return false;
    }
    if (value.length < 2) {
      setFieldError(
        nombresInput,
        errorElements.nombres,
        "El nombre debe tener al menos 2 caracteres."
      );
      return false;
    }
    setFieldError(nombresInput, errorElements.nombres, "");
    return true;
  }

  function validateCorreo() {
    const value = correoInput.value.trim();
    if (!value) {
      setFieldError(
        correoInput,
        errorElements.correo,
        "Por favor, ingresa tu correo electrónico."
      );
      return false;
    }
    if (!emailRegex.test(value)) {
      setFieldError(correoInput, errorElements.correo, "Ingresa un correo electrónico válido.");
      return false;
    }
    setFieldError(correoInput, errorElements.correo, "");
    return true;
  }

  function validateEdad() {
    const rawValue = edadInput.value.trim();
    if (!rawValue) {
      setFieldError(edadInput, errorElements.edad, "Por favor, ingresa tu edad.");
      return false;
    }
    const age = Number(rawValue);
    const maxAge = config.maxAge;
    if (!Number.isInteger(age) || age < 1 || (maxAge !== undefined && age > maxAge)) {
      const msg =
        maxAge !== undefined
          ? `Ingresa una edad válida entre 1 y ${maxAge} años.`
          : "Ingresa un número entero positivo para la edad.";
      setFieldError(edadInput, errorElements.edad, msg);
      return false;
    }
    setFieldError(edadInput, errorElements.edad, "");
    return true;
  }

  function clearErrors() {
    setFieldError(nombresInput, errorElements.nombres, "");
    setFieldError(correoInput, errorElements.correo, "");
    setFieldError(edadInput, errorElements.edad, "");
  }

  function clearFeedback() {
    clearErrors();
    resultBox.hidden = true;
    resultBox.classList.remove("is-error");
    resultBox.innerHTML = "";
  }

  nombresInput.addEventListener("input", () => {
    if (nombresInput.classList.contains("is-invalid")) validateNombres();
  });
  correoInput.addEventListener("input", () => {
    if (correoInput.classList.contains("is-invalid")) validateCorreo();
  });
  edadInput.addEventListener("input", () => {
    if (edadInput.classList.contains("is-invalid")) validateEdad();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const isNombresValid = validateNombres();
    const isCorreoValid = validateCorreo();
    const isEdadValid = validateEdad();

    if (!isNombresValid || !isCorreoValid || !isEdadValid) {
      resultBox.hidden = true;
      return;
    }

    const nombres = nombresInput.value.trim();
    const correo = correoInput.value.trim();
    const edad = parseInt(edadInput.value.trim(), 10);

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Enviando...";

    try {
      await config.onSubmit({ nombres, correo, edad });
      preserveFeedbackOnReset = true;
      form.reset();
      showSuccessMessage(resultBox, config.successSubtitle, nombres, correo, edad);
      nombresInput.focus();
    } catch (error) {
      showErrorMessage(
        resultBox,
        error instanceof Error
          ? `Ocurrió un error al guardar los datos: ${error.message}`
          : "Ocurrió un error de conexión. Intenta nuevamente."
      );
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });

  form.addEventListener("reset", () => {
    if (preserveFeedbackOnReset) {
      preserveFeedbackOnReset = false;
      clearErrors();
      return;
    }
    setTimeout(clearFeedback, 0);
  });
}

async function saveContactoToSupabase(contacto) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      Prefer: "return=minimal",
    },
    body: JSON.stringify(contacto),
  });

  if (!response.ok) {
    let errorDetail = `Error del servidor (${response.status}).`;
    try {
      const errorBody = await response.json();
      if (errorBody && errorBody.message) {
        errorDetail = errorBody.message;
      }
    } catch {
      // Ignore JSON parse errors on empty error responses.
    }
    throw new Error(errorDetail);
  }
}

async function saveContactoToAirtable({ nombres, correo, edad }) {
  const url = `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${AIRTABLE_TABLE_NAME}`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${AIRTABLE_PAT}`,
    },
    body: JSON.stringify({
      records: [
        {
          fields: {
            Nombres: nombres,
            correo,
            edad: parseInt(edad, 10),
          },
        },
      ],
    }),
  });

  if (!response.ok) {
    let errorDetail = `Error de Airtable (${response.status}).`;
    try {
      const errorBody = await response.json();
      if (errorBody && errorBody.error) {
        errorDetail =
          typeof errorBody.error === "string"
            ? errorBody.error
            : errorBody.error.message || errorBody.error.type || errorDetail;
      }
    } catch {
      // Ignore JSON parse errors on empty error responses.
    }
    throw new Error(errorDetail);
  }

  return response.json();
}

setupContactForm({
  formId: "contact-form",
  nombresId: "nombres",
  correoId: "correo",
  edadId: "edad",
  submitBtnId: "submit-btn",
  resultBoxId: "result-box",
  errorNombresId: "error-nombres",
  errorCorreoId: "error-correo",
  errorEdadId: "error-edad",
  maxAge: 120,
  successSubtitle: "Tu mensaje se envió y se guardó correctamente en Supabase.",
  onSubmit: saveContactoToSupabase,
});

setupContactForm({
  formId: "airtable-form",
  nombresId: "airtable-nombres",
  correoId: "airtable-correo",
  edadId: "airtable-edad",
  submitBtnId: "airtable-submit-btn",
  resultBoxId: "airtable-result-box",
  errorNombresId: "error-airtable-nombres",
  errorCorreoId: "error-airtable-correo",
  errorEdadId: "error-airtable-edad",
  successSubtitle: "Tu mensaje se envió y se guardó correctamente en Airtable.",
  onSubmit: saveContactoToAirtable,
});
