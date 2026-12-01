local RESOURCE = GetCurrentResourceName()
local VERSION  = GetResourceMetadata(RESOURCE, 'version', 0)
local REPO     = 'ReluctantDevelopment/reluctant-handling'

local function IsNewer(latest, current)
    local a, b = {}, {}
    for n in latest:gmatch('%d+') do a[#a + 1] = tonumber(n) end
    for n in current:gmatch('%d+') do b[#b + 1] = tonumber(n) end
    for i = 1, math.max(#a, #b) do
        local x, y = a[i] or 0, b[i] or 0
        if x ~= y then return x > y end
    end
    return false
end

AddEventHandler('onResourceStart', function(resource)
    if resource ~= RESOURCE then return end

    print('^5[reluctant-handling]^7 v' .. VERSION .. ' started')

    PerformHttpRequest(('https://api.github.com/repos/%s/releases/latest'):format(REPO), function(status, body)
        if status ~= 200 or not body then return end
        local latest = body:match('"tag_name"%s*:%s*"v?([^"]+)"')
        if not latest or not IsNewer(latest, VERSION) then return end
        print('^3[reluctant-handling]^7 Update available: v' .. latest .. ' (you have v' .. VERSION .. ')')
        print(('^3[reluctant-handling]^7 https://github.com/%s/releases/latest'):format(REPO))
    end, 'GET', '', { ['User-Agent'] = 'reluctant-handling-version-check' })
end)

local function CanAccessMenu(source)
    return not Config.checkAce or IsPlayerAceAllowed(source, Config.ace)
end

RegisterNetEvent('reluctant-handling:permissions', function()
    local src = source
    if not CanAccessMenu(src) then
        TriggerClientEvent('reluctant-handling:denied', src)
        return
    end
    TriggerClientEvent('reluctant-handling:open', src)
end)
