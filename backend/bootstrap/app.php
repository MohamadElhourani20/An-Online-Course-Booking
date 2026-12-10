<?php

use App\Http\Middleware\EnsureRole;
use App\Http\Middleware\EnsureUserIsActive;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        // Sanctum first-party SPA authentication (cookie + CSRF protection).
        $middleware->statefulApi();
        $middleware->throttleApi();

        // This application has no server-rendered login page. Without this, an unauthenticated request that
        // omits "Accept: application/json" made Laravel look for a "login" route and answer 500 instead of 401.
        $middleware->redirectGuestsTo(fn () => null);

        $middleware->alias([
            'role' => EnsureRole::class,
            'active' => EnsureUserIsActive::class,
        ]);

        $middleware->append(SecurityHeaders::class);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson()
        );

        /*
         * One consistent JSON error format for the whole API:
         *   { "message": "...", "code": "...", "errors": { field: [..] }? }
         * Stack traces and internal details are NEVER returned.
         */
        $exceptions->render(function (Throwable $e, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            // Validation errors use Laravel's standard 422 { message, errors } body.
            if ($e instanceof ValidationException) {
                return null;
            }

            if ($e instanceof AuthenticationException) {
                return response()->json([
                    'message' => 'You are not logged in or your session has expired. Please log in again.',
                    'code' => 'unauthenticated',
                ], 401);
            }

            if ($e instanceof HttpExceptionInterface) {
                [$message, $code] = match ($e->getStatusCode()) {
                    403 => ['You are not allowed to perform this action.', 'forbidden'],
                    404 => ['The requested resource was not found.', 'not_found'],
                    405 => ['This method is not allowed for the requested resource.', 'method_not_allowed'],
                    419 => ['Your session has expired. Please reload the page and try again.', 'csrf_mismatch'],
                    429 => ['Too many requests. Please slow down and try again shortly.', 'too_many_requests'],
                    503 => ['The service is temporarily unavailable. Please try again later.', 'service_unavailable'],
                    default => [$e->getStatusCode() >= 500
                        ? 'Something went wrong on our side. Please try again later.'
                        : 'The request could not be processed.', 'http_error'],
                };

                return response()->json(['message' => $message, 'code' => $code], $e->getStatusCode(), $e->getHeaders());
            }

            if ($e instanceof QueryException || $e instanceof PDOException) {
                return response()->json([
                    'message' => 'The service is temporarily unavailable. Please try again later.',
                    'code' => 'service_unavailable',
                ], 503);
            }

            return response()->json([
                'message' => 'Something went wrong on our side. Please try again later.',
                'code' => 'server_error',
            ], 500);
        });
    })->create();
