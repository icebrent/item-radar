Component({ properties: { title: String, description: String, actionText: String }, methods: { action() { this.triggerEvent('action') } } })
