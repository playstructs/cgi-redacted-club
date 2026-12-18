// Changes to structs-webapp's sources, as [exact upstream text, replacement]
// pairs per upstream file (rc/overlay.cjs applies them).
//
// structs-webapp is served by its guild and reaches the guild API at /api,
// with a session cookie, and GRASS and the chain node on the same host. This
// page (structs.redactedclub.com) hosts none of them: these patches send webapp to
// Redacted Club's (0-10) services, as rc/runtime/guild.js reads them, with a
// bearer token instead of the cookie. The rest puts Redacted Club where webapp's
// sign-up and tutorial name SN Corp.

const GUILD = 'Redacted Club';
const GUILD_CAPS = 'REDACTED CLUB';
const TAG = 'RC';

// The nav label of every sign-up and orientation screen.
const navLabel = [["'SN.Corporation'", `'${GUILD}'`]];

// The signup logo: Redacted Club's badge and motto in SN Corp's 192px slot.
const logo = [
  ['src="/img/logo-snc.gif"', 'src="/rc/img/redacted-club-badge.png"'],
  ['alt="SNC logo"', `alt="${GUILD} logo"`],
  ['>WE KNOW BETTER.</h2>', '>DWTLK</h2>'],
];

const guildApi = path => `Object.defineProperty(this, 'apiUrl', {get: () => \`\${__rc.guild.api}${path}\`, enumerable: true});`;

module.exports = {
  'js/index.js': [
    // Nothing below may run before the guild, and so its services, is known.
    // The tutorial is a simulation and needs no guild.
    ['const tutorialMode = TutorialMode.isActive();', 'if (!TutorialMode.isActive()) await __rc.guild.ready;\nconst tutorialMode = TutorialMode.isActive();'],
    ['`ws://${window.location.hostname}:1443`', '(__rc.guild.grass || `ws://${window.location.hostname}:1443`)'],
  ],
  'js/managers/SigningClientManager.js': [
    [': `ws://${window.location.hostname}:26657`)', ': (__rc.guild.chainWs || `ws://${window.location.hostname}:26657`))'],
    // Under the current protocol the signing queue only sends a player's own
    // messages built from a gameplay intent; a plain queued message is refused
    // ("Queued intent requires current-protocol preparation"). Upstream moved
    // MsgPlayerUpdateName there but not MsgPlayerUpdatePfp, which sets a
    // sign-up bunny as the player's pfp (rc/runtime/pfp.js).
    [
      "const id = this.queue.enqueueImmediate(\n      '/structs.structs.MsgPlayerUpdatePfp',",
      "const id = this.queue.enqueueGameplayImmediate(\n      '/structs.structs.MsgPlayerUpdatePfp',",
    ],
  ],
  'js/util/GameplayIntent.js': [
    // Like the name, a player's own pfp: the native handler, exercised by the
    // signed simulation, checks the signer's authority over the player.
    [
      "  '/structs.structs.MsgPlayerUpdateName': null,\n",
      "  '/structs.structs.MsgPlayerUpdateName': null,\n  '/structs.structs.MsgPlayerUpdatePfp': null,\n",
    ],
  ],
  'js/api/GuildAPI.js': [
    ["this.apiUrl = '/api';", guildApi('')],
    // This page's guild is fixed (0-10), never looked up: /guild/this is the
    // API host's own guild, and Redacted Club shares SN Corp's API.
    ['`${this.apiUrl}/guild/this`', '`${this.apiUrl}/guild/${__rc.guild.id}`'],
    // /auth/token takes the same signed login as /auth/login and answers with a bearer token.
    [
      'const jsonResponse = await this.ajax.post(`${this.apiUrl}/auth/login`, loginRequestDTO, {...options, reauthenticate: false});',
      'const jsonResponse = await this.ajax.post(`${this.apiUrl}/auth/token`, loginRequestDTO, {...options, reauthenticate: false});\n'
      + '    __rc.guild.setToken(jsonResponse?.success ? jsonResponse.data?.access_token : null);',
    ],
    [
      'const jsonResponse = await this.ajax.post(`${this.apiUrl}/auth/logout`, {}, options);',
      'const jsonResponse = await this.ajax.post(`${this.apiUrl}/auth/logout`, {}, options);\n    __rc.guild.setToken(null);',
    ],
  ],
  'js/framework/JsonAjaxer.js': [
    ["headers: {\n        'Content-Type': 'application/json'\n      },", "headers: {\n        'Content-Type': 'application/json',\n        ...__rc.guild.headers()\n      },"],
  ],
  'js/managers/AuthManager.js': [
    // Before any guild API call, recovery checks on chain that the player is in
    // this guild, moving them here from another guild, and stops if they are
    // not: a shared guild API may log in another guild's player (recovery.js).
    [
      'import {MenuPage} from "../framework/MenuPage";',
      'import {MenuPage} from "../framework/MenuPage";\nimport {MenuWaitingViewModel} from "../view_models/generic/MenuWaitingViewModel";',
    ],
    [
      'const primaryAddress = this.gameState.signingAccount.address;\n    const guildId = this.gameState.thisGuild.id;',
      'const primaryAddress = this.gameState.signingAccount.address;\n'
      + '    await __rc.recovery.ensureInThisGuild(this, primaryAddress, signal, MenuWaitingViewModel.setMessage);\n'
      + '    const guildId = this.gameState.thisGuild.id;',
    ],
  ],
  'js/telemetry/OnboardingTelemetry.js': [
    // Onboarding and tutorial runs are reported under this interface's own
    // name. Guilds take a slug here (RegexPattern::SLUG), which allows the dots.
    ["ONBOARDING_INTERFACE_NAME = 'structs-webapp'", "ONBOARDING_INTERFACE_NAME = 'structs.redactedclub.com'"],
    ['fetch(ENDPOINT, {', 'fetch(`${__rc.guild.api}/onboarding/events`, {'],
    ['navigator.sendBeacon(ENDPOINT, body)', 'navigator.sendBeacon(`${__rc.guild.api}/onboarding/events`, body)'],
  ],
  // Like GuildAPI's: these APIs live on the guild, not on this page's host.
  'js/api/InfluenceAPI.js': [
    ["this.apiUrl = '/api/influence';", guildApi('/influence')],
  ],
  // Read by the public Sector Blitz leaderboard (/sector-blitz), which waits here
  // for the guild, and by spectating a raid (/?spectate=<planet>).
  'js/api/PublicSectorBlitzAPI.js': [
    ["this.apiUrl = '/api/public/sector-blitz';", guildApi('/public/sector-blitz')],
    ['    const response = await fetch(', '    await __rc.guild.ready;\n    const response = await fetch('],
  ],

  // Players' own pictures (rc/runtime/pfp.js): every portrait shows a player's
  // pfp URL, over webapp's generated layers, which remain the fallback. The URL
  // rides in the render attributes, which every portrait already receives.
  'js/models/PfpClientRenderAttributes.js': [
    ['    return new PfpClientRenderAttributes(\n      obj.head ?? null,', '    return __rc.pfp.keepUrl(obj, new PfpClientRenderAttributes(\n      obj.head ?? null,'],
    ['      obj.background ?? null\n    );', '      obj.background ?? null\n    ));'],
  ],
  'js/factories/PlayerFactory.js': [
    ['player.pfp_client_render_attributes = PfpClientRenderAttributes.fromJson(player.pfp_client_render_attributes);',
      'player.pfp_client_render_attributes = __rc.pfp.attributes(player.pfp, PfpClientRenderAttributes.fromJson(player.pfp_client_render_attributes));'],
  ],
  'js/factories/PlayerSearchResultDTOFactory.js': [
    ['player.pfp_client_render_attributes = PfpClientRenderAttributes.fromJson(player.pfp_client_render_attributes);',
      'player.pfp_client_render_attributes = __rc.pfp.attributes(player.pfp, PfpClientRenderAttributes.fromJson(player.pfp_client_render_attributes));'],
  ],
  'js/view_models/login/ActivateDeviceVerifyViewModel.js': [
    ['PfpClientRenderAttributes.fromJson(this.activationCodeInfo.pfp_client_render_attributes)',
      '__rc.pfp.attributes(this.activationCodeInfo.pfp, PfpClientRenderAttributes.fromJson(this.activationCodeInfo.pfp_client_render_attributes))'],
  ],
  'js/view_models/components/PfpViewerComponent.js': [
    ['  renderHTML() {\n    if (!this.pfp) {', '  renderHTML() {\n    return __rc.pfp.html(this.pfp, this.renderLayersHTML());\n  }\n\n  renderLayersHTML() {\n    if (!this.pfp) {'],
  ],
  // The player's own profile: the edit button on their portrait opens the
  // gallery (rc/runtime/bunnies.js), and the picture they choose is set on chain.
  'js/view_models/account/AccountProfileViewModel.js': [
    ['<div class="profile-header-image">${pfpViewer.renderHTML()}</div>', '<div class="profile-header-image">${pfpViewer.renderHTML()}</div>${__rc.bunnies.profileButtonHTML(this)}'],
    ['  initPageCode() {\n    if (this.isOwnProfile) {\n', '  initPageCode() {\n    if (this.isOwnProfile) {\n      __rc.bunnies.mountProfile(this, MenuPage);\n'],
  ],
  // No recovery key section in sign-up (runtime/account.js): once the player
  // has chosen their name the key is made and the account created, with
  // nothing shown, explained or confirmed, and sign-up goes on to Success.
  'js/controllers/AuthController.js': [
    [
      '  signupRecoveryKeyIntro() {\n    const viewModel = new RecoveryKeyIntroViewModel();\n    viewModel.render();\n  }',
      '  signupRecoveryKeyIntro() {\n    __rc.account.createAccount(this, MenuPage);\n  }',
    ],
  ],
  'js/view_models/signup/SignupSuccessViewModel.js': [
    ...navLabel,
    ['<div>Keep your Recovery Key safe; you will need it if you lose access to your account.</div>',
      '<div>Your account has been created.</div>'],
  ],
  // The Account page: Download Player (a file holding the mnemonic) in place
  // of Log Out.
  'js/view_models/account/AccountIndexViewModel.js': [
    ['<button id="${this.logoutBtnId}" class="sui-screen-btn sui-mod-destructive">Log Out</button>',
      '${__rc.account.downloadButtonHTML(this)}'],
    [
      "    document.getElementById(this.logoutBtnId).addEventListener('click', () => {\n      MenuPage.router.goto('Account', 'logoutConfirm');\n    });\n",
      "    __rc.account.bindDownload(this);\n",
    ],
  ],
  // Sign-up: "Choose bunny" beside the generated picture (rc/runtime/bunnies.js).
  'js/view_models/signup/SetPfpViewModel.js': [
    ...navLabel,
    ['    this.initPfp();\n', '    this.initPfp();\n    __rc.bunnies.mount(this, MenuPage);\n'],
  ],
  'js/view_models/signup/SetUsernameViewModel.js': navLabel,

  // Redacted Club in place of SN Corp.
  'templates/game/index.html.twig': [
    ['{% block title %}Structs{% endblock %}', `{% block title %}${GUILD} | Structs{% endblock %}`],
  ],
  'js/tutorial/TutorialCopy.js': [
    ['`SN.CORP certifies that you now meet', `\`${GUILD_CAPS} certifies that you now meet`],
  ],
  'js/tutorial/TutorialWorld.js': [
    ["name: 'SN.Corporation',", `name: '${GUILD}',`],
    ["tag: 'SNC',", `tag: '${TAG}',`],
  ],
  // The connecting animation, its box reading RC (rc/make_loading.py).
  'js/view_models/tutorial/TutorialStatusViewModel.js': [
    ["imageSrc = '/img/loading.gif',", "imageSrc = '/rc/img/loading.gif',"],
    ["'Computer connecting to SN.C'", `'Computer connecting to ${GUILD}'`],
  ],
  'js/view_models/login/LoggingInViewModel.js': [
    ['src="/img/loading.gif" alt="Computer connecting to SN.C"', `src="/rc/img/loading.gif" alt="Computer connecting to ${GUILD}"`],
  ],
  'js/view_models/signup/ConnectingToCorp2ViewModel.js': [...navLabel, ...logo],
  'js/view_models/signup/Orientation1ViewModel.js': [
    ...navLabel,
    ['new career with SN.CORP.`', `new career with ${GUILD_CAPS}.\``],
    ['>SN.CORPORATION</span>', `>${GUILD_CAPS}</span>`],
  ],
  // The video presentation's offer and the player's answer share the logo.
  'js/view_models/signup/OrientationPresentationOfferViewModel.js': [
    ...navLabel,
    ...logo,
    [' * The SN.CORP logo body', ' * The guild logo body'],
    ['the proud history of SN.CORP.', `the proud history of ${GUILD_CAPS}.`],
  ],
  'js/view_models/signup/OrientationResponseViewModel.js': [
    ...navLabel,
    ['learn how SN.CORP became', `learn how ${GUILD_CAPS} became`],
  ],
  'js/view_models/signup/Orientation2ViewModel.js': [
    ['you have been contracted by SN.CORPORATION, a founding member of the', `you have been contracted by ${GUILD_CAPS}, a founding member of the`],
  ],
  'js/view_models/signup/Orientation3ViewModel.js': navLabel,
  'js/view_models/signup/Orientation4ViewModel.js': [
    ...navLabel,
    ['data-sui-tooltip="SN.CORP accepts no responsibility', `data-sui-tooltip="${GUILD_CAPS} accepts no responsibility`],
  ],
  'js/view_models/signup/Orientation5ViewModel.js': navLabel,
  'js/view_models/signup/Orientation7ViewModel.js': [
    ...navLabel,
    ['harvest Alpha Matter on behalf of SN.CORPORATION and its clients.`', `harvest Alpha Matter on behalf of ${GUILD_CAPS} and its clients.\``],
  ],
  'js/view_models/signup/Orientation8ViewModel.js': navLabel,
  'js/view_models/signup/OrientationEndViewModel.js': [
    ...navLabel,
    ['frontier regions, SN.CORP requires', `frontier regions, ${GUILD_CAPS} requires`],
  ],
  'js/view_models/signup/OrientationNoResponsibilityViewModel.js': [
    ['`SN.CORPORATION accepts no responsibility', `\`${GUILD_CAPS} accepts no responsibility`],
  ],
  'js/view_models/signup/IncomingCall3ViewModel.js': [
    ['`<strong>SN.CORP:</strong> Greetings, Struct. Congratulations on your new career with SN.CORPORATION.',
      `\`<strong>${GUILD_CAPS}:</strong> Greetings, Struct. Congratulations on your new career with ${GUILD_CAPS}.`],
  ],
  // webapp's recovery key screens, which this sign-up never shows.
  'js/view_models/signup/RecoveryKeyCreationViewModel.js': navLabel,
  'js/view_models/signup/RecoveryKeyConfirmationViewModel.js': navLabel,
  'js/view_models/templates/OrientationStructDeployedTemplate.js': navLabel,
  'js/view_models/templates/HRBotTalkingTemplate.js': navLabel,
  // The Performance Review (objectives): its dialogue and arrival briefing.
  'js/i18n/en/sequences.js': [
    ['all SN.CORP employees must complete', `all ${GUILD_CAPS} employees must complete`],
    ['continuing value to SN.CORP by completing', `continuing value to ${GUILD_CAPS} by completing`],
    ["'briefing.sn-corporation': 'SN.Corporation',", `'briefing.sn-corporation': '${GUILD}',`],
  ],
  'js/i18n/en/objectives.js': [
    ['top 99.999% of all SN.CORP employees.', `top 99.999% of all ${GUILD_CAPS} employees.`],
    ["'SN.CORP values your contributions.", `'${GUILD_CAPS} values your contributions.`],
    ['bottom 1% of all SN.CORP employees.', `bottom 1% of all ${GUILD_CAPS} employees.`],
    ['keep up with SN.CORP quotas', `keep up with ${GUILD_CAPS} quotas`],
  ],
};
