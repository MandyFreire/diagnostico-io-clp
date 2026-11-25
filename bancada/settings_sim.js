module.exports = { uiPort: 1880, flowFile: 'flows_sim.json', userDir: __dirname, credentialSecret: false,
  functionGlobalContext: { Modbus: require('jsmodbus'), net: require('net') },
  editorTheme: { tours: false, projects: { enabled: false }, header: { title: 'Simulador de campo' } } };
