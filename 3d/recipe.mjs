export function applyIngredient(recipe, step, id) {
  if (step >= recipe.correctOrder.length || !recipe.ingredients.some((item) => item.id === id)) return null;
  if (recipe.correctOrder[step] === id) {
    const effect = recipe.stepSuccess[step];
    return { step: step + 1, correct: true, color: effect.liquidColor, particles: effect.smokeColor, message: effect.message };
  }
  return {
    step, correct: false, color: '#45334c', particles: '#a783ab',
    message: recipe.wrongHints[id] || recipe.wrongHints['wrong_order_step' + step],
  };
}
