<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Services\StatsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function __invoke(Request $request, StatsService $stats): JsonResponse
    {
        $request->validate(['months' => ['nullable', 'integer', 'min:1', 'max:12']]);

        return response()->json(['data' => $stats->reports($request->integer('months', 6))]);
    }
}
