# Attach to a running process, without changing or restarting it.
py-spy top --pid 12345

# Record a flame graph of a script.
py-spy record --output profile.svg -- python report.py
