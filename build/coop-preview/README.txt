Sunny Bay Heroes 1.1.8 co-op preview for Windows x64

Extract the entire ZIP before running the launchers. The preview is portable.
Its game folders and co-op data live in test-state. The normal wrapper profile
and solo save are separate.

1. Start co-op server.bat starts the local relay. The machine hosting the relay
   needs Node.js. Keep the host token shown in that window private.
2. Launch co-op client.bat opens client 1. Run the same launcher with argument
   2 from a terminal for a second local client. On a second PC, use client 1.
   If game setup opens, select the folder containing the game's index.html.
3. The host runs /coop host ws://127.0.0.1:8765/ghosts and enters the token.
   The guest runs /coop join ws://127.0.0.1:8765/ghosts ROOMCODE.
   On the same network, run Start co-op server.bat --lan and use the
   printed LAN address in both commands. If multiple addresses are listed,
   set RELAY_HOST to the server's Wi-Fi or Ethernet IPv4 address.
   On different networks, both players use the same private WSS endpoint.
   See the coop-jeep-test branch README for relay bind and TLS settings.
4. Press E at a parked car or scooter to share it, or use /coop jeep as host.
   The host traffic stream includes guest-side collisions and visible drivers.
   The host runs /coop save to publish a checkpoint. Joiners load it, and
   players in the room can use /coop load to apply a newer one.
