fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'reluctant-handling'
author 'Reluctant'
description 'In-game vehicle handling editor'
version '1.0.0'
repository 'https://github.com/ReluctantDevelopment/reluctant-handling'

shared_script 'config.lua'
client_script 'client/main.lua'
server_script 'server/main.lua'

ui_page 'web/build/index.html'

files {
    'web/build/index.html',
    'web/build/assets/*.js',
    'web/build/assets/*.css',
}
