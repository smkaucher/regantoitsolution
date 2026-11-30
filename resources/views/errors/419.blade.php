<!doctype html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex">
    <title>Page expired</title>
    @include('partials.favicons')
    <style>body{font-family:system-ui,Arial,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#0b1c2a;color:#fff;text-align:center;padding:1rem}a{color:#9fcbe6}</style>
</head>
<body>
<div>
    <h1>Page expired</h1>
    <p>Your session timed out. Please go back, refresh the page and try again.</p>
    <p><a href="javascript:history.back()">← Go back</a> · <a href="{{ url('/') }}">Home</a></p>
</div>
</body>
</html>
