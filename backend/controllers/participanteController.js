import ParticipanteRepository from "../repositories/participanteRepository.js";

export default class ParticipanteController {
  #repo;

  constructor(repo = new ParticipanteRepository()) {
    this.#repo = repo;
  }

  async obterParticipantesSala(req, res) {
    try {
      let { salaId } = req.params;

      if (salaId) {
        let participantes = await this.#repo.obterParticipantesSala(salaId);
        if (!participantes.some(p => Number(p.usu_id) === Number(req.usuario.id))) {
          return res.status(403).json({ msg: "O usuário não está ativo nessa sala!" });
        }
        return res.status(200).json(participantes);
      } else {
        return res.status(400).json({ msg: "ID da sala não foi encontrado!" });
      }
    } catch (ex) {
      console.log(ex);
      return res.status(500).json({ msg: "Erro interno no servidor!" });
    }
  }
}
