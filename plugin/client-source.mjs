// Embedded verbatim by build.mjs. All inputs to this browser module must be
// parameters or DSH-provided services. Never fetch an image from chat text.
export function register(loader, key, toolName, images) {
  const slot = 'conversation.chat.turnTail';
  const known = id => typeof id === 'string' && Object.hasOwn(images, id);
  function selection(event) {
    const data = event.data;
    const info = data?.meta?.[key];
    if (!info || !known(info.id) || !Number.isSafeInteger(info.turn) || info.turn < 0) return null;
    if (event.type === 'tool/result') {
      if (!data.message || data.message.isError || data.turn !== info.turn) return null;
    } else if (event.type === 'tool/ptc-dispatch') {
      if (data.name !== toolName || data.isError !== false) return null;
    } else {
      return null;
    }
    return info;
  }
  // A state-only conversation definition. One Context per turn across both
  // native and PTC events. A replay or repeated call keeps the first sticker.
  const definition = {
    kind: key,
    match(event) {
      const info = selection(event);
      return info && {id: String(info.turn), role: 'start'};
    },
    start(_context, match) {
      const {turn, id} = selection(match.event);
      return {turn, id};
    },
    update: context => context.state,
    buildLocationData({state}, scope, previous) {
      if (scope !== 'turn' || !state) return null;
      if (previous?.kind === 'turn' && previous.key === key &&
          previous.turn === state.turn && previous.value === state.id) return previous;
      return {kind: 'turn', turn: state.turn, key, value: state.id};
    },
  };
  loader.load({
    id: key,
    factory(require) {
      const React = require('react');
      function Sticker({turn}) {
        const id = turn.data.get(key);
        if (!known(id)) return null;
        return React.createElement('img', {
          src: images[id], alt: '', width: 148, height: 148,
          style: {display: 'block', maxWidth: '100%', height: 'auto'},
        });
      }
      return {
        name: key,
        inject: ['slots', 'uiConversation'],
        apply(ctx) {
          ctx.uiConversation.events.register(definition);
          // This list sits outside the collapsible process group. It can also
          // contain the official file card and entries from other plugins.
          ctx.slots.inject(slot, () => ctx.slots.register({name: slot, id: key}, Sticker));
        },
      };
    },
  });
}
