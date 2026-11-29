// Compõe os serviços por área; regras de negócio ficam nos arquivos de cada área.
module.exports = modelos => {
  const context = {
    ...modelos,
    ...require("../utils/validacoes"),
    ...require("./relacionamentos")(modelos),
  };
  return {
    ...require("./pessoasService")(context),
    ...require("./financeiroService")(context),
    ...require("./modalidadesService")(context),
    ...require("./turmasInscricoesService")(context),
  };
};
