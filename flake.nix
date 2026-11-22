{
  description = "Development environment for Bitácora municipal";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { nixpkgs, ... }:
    let
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "x86_64-darwin"
        "aarch64-darwin"
      ];

      forEachSystem = f:
        nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});
    in
    {
      # This makes `nix shell` provide the same tools as the development shell.
      packages = forEachSystem (pkgs: {
        default = pkgs.buildEnv {
          name = "bitacora-muni-tools";
          paths = [ pkgs.nodejs pkgs.codex ];
        };
      });

      devShells = forEachSystem (pkgs: {
        default = pkgs.mkShell {
          packages = [ pkgs.nodejs pkgs.codex pkgs.fish ];
          shellHook = ''
            exec fish
          '';
        };
      });
    };
}
