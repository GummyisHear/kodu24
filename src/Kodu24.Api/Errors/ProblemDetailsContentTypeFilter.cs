using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace Kodu24.Api.Errors;

/// <summary>
/// Kontrollerite <c>[Produces("application/json")]</c> kirjutab üle ka MVC enda veavastuste tüübi
/// (nt automaatne valideerimine, 400). See filter paneb ProblemDetails vastustele tagasi õige tüübi
/// <c>application/problem+json</c>, et kõik vead oleksid ühesugused.
/// </summary>
public class ProblemDetailsContentTypeFilter : IAlwaysRunResultFilter, IOrderedFilter
{
    // Viimasena, st pärast [Produces] atribuuti. Registreeri isendina (Filters.Add(new ...)):
    // Filters.Add<T>() kasutaks oma järjekorda (0) ja see väärtus ei loeks.
    public int Order => int.MaxValue;

    public void OnResultExecuting(ResultExecutingContext context)
    {
        if (context.Result is not ObjectResult { Value: ProblemDetails } result)
            return;

        result.ContentTypes.Clear();
        result.ContentTypes.Add("application/problem+json");
    }

    public void OnResultExecuted(ResultExecutedContext context) { }
}
