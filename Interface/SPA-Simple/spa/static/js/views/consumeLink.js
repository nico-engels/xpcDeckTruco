import AbstractView from './abstractview.js';
import game from './game.js';

export default class extends AbstractView {
  constructor(params) {
    super(params);

    this.setTitle('xpcDeckTruco | Acessando o link');
  }

  getHtml() {
    return `
      <h1>Carregando o jogo...</h1>
    `;
  }

  async afterLoad() {
    if (!this.params.linkToken)
      return;

    let deviceId = localStorage.getItem('deviceId');
    if (!deviceId) {
      deviceId = crypto.randomUUID();

      localStorage.setItem('deviceId', deviceId);
    }

    const req = await fetch('/api-truco/auth/pre-game/consume', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        playerLink: this.params.linkToken,
        deviceId,
      }),
    });

    if (req.status === 200) {
      const ret = await req.json();

      sessionStorage.setItem('jwtToken', ret.data.accessToken);
      sessionStorage.setItem('refreshToken', ret.data.refreshToken);
      sessionStorage.setItem('expireInToken', ret.data.expiresIn);

      const view = new game({ gameId: ret.data.gameId });

      document.querySelector('#app').innerHTML = await view.getHtml();
      history.pushState(null, null, location.pathname);
      location.pathname = `/jogos/${ret.data.gameId}`;
    }

  }
}
