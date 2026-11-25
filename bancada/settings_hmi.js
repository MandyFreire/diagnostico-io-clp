module.exports = { uiPort: 1881, flowFile: process.env.FLOWS || 'flows_hmi.json', userDir: __dirname, credentialSecret: false,
  functionGlobalContext: { Modbus: require('jsmodbus'), net: require('net') },
  editorTheme: { tours: false, projects: { enabled: false }, header: { title: 'Supervisório (IHM)' } } };
