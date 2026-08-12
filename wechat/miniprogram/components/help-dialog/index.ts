Component({
  properties: {
    open: { type: Boolean, value: false },
    title: { type: String, value: '' },
    description: { type: String, value: '' },
  },
  methods: {
    close() { this.triggerEvent('close') },
    stop() {},
  },
})
