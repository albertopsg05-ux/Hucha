// Conecta un formulario con la función que lo guarda. Mientras guarda no atiende otro envío:
// así dos toques seguidos en «Guardar» no apuntan lo mismo dos veces.
export function submitOnce(form, save) {
  let isSaving = false;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isSaving) return;
    isSaving = true;
    try {
      await save();
    } finally {
      isSaving = false;
    }
  });
}
