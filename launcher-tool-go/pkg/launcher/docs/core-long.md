## Code overview

Source code can be found in the `core2/` folder and `provider-integration/shared/` folder. Changes are _not_
hot-reloaded and the service must be manually restarted.

The _shared_ code-base contains _API definitions, core model definitions_ along with the _RPC, auditing and logging
system_. API and model definitions are split by deployments.

The _Core2_ code-base is split into a package per deployment and favors a flat package hierarchy.

- **Foundation:** Contains the foundational code of UCloud required for all other parts of the system. Deals with users,
  projects and similar metadata.
- **Accounting:** Handles resource grants for different "products" and associated usage reporting from service
  providers.
- **Orchestrator:** Communicates with service providers to facilitate commands from the user (e.g. browse files).

## Troubleshooting

If the launcher reports that UCloud is not running, or gives up waiting for the core server, even though the
containers are healthy, your system may be unable to resolve `ucloud.localhost.direct`. Some VPN clients and
endpoint security products strip DNS answers which point to `127.0.0.1` (DNS-rebinding protection). The launcher
connects to `127.0.0.1` directly and keeps working, but a browser does not. Add the name to your hosts file or
enable Secure DNS (DNS-over-HTTPS) in your browser. See the launcher documentation for the exact hostnames.

You can use the API server using the following:

- **URL:** https://ucloud.localhost.direct/
- **Username:** `user`
- **Password:** `mypassword`

You can attach a debugger to the server
(in Goland: Edit configurations → Go Remote):

- **Host:** `localhost`
- **Port:** `51245`

The database server is directly accessible by connecting to:

- **Host:** `localhost`
- **Port:** `35432`
- **Database:** `postgres`
- **User:** `postgres`
- **Password:** `postgrespassword`
