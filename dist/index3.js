"use strict";
var NodeGeocoder = require('node-geocoder');
var geocoder = NodeGeocoder({
    provider: 'opencage',
    apiKey: 'b41adda388474247a3b9943ae1cb75cb'
});
// Using callback
geocoder.geocode('23.2194048, 77.4111232', function (err, res) {
    console.log(res);
});
geocoder.geocode('29 champs elysée paris', function (err, res) {
    console.log(res);
});
// Or using Promise
geocoder.geocode('37.4396, -122.1864')
    .then(function (res) {
    console.log(res);
})
    .catch(function (err) {
    console.log(err);
});
