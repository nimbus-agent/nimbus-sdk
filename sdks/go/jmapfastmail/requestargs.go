// The method-call arguments §7's three request builders share.

package jmapfastmail

func bodyProperties() []string {
	return []string{"partId", "blobId", "size", "name", "type", "disposition"}
}

// emailGetArgs is §7.1's shared Email/get arguments, with the ids reference spliced in.
func emailGetArgs(accountID string, idsRef map[string]any) map[string]any {
	args := map[string]any{"accountId": accountID}
	for k, v := range idsRef {
		args[k] = v
	}
	args["properties"] = EmailProperties()
	args["fetchTextBodyValues"] = true
	args["maxBodyValueBytes"] = MaxBodyValueBytes
	args["bodyProperties"] = bodyProperties()
	return args
}

// queryThenGet is §7.2's Email/query → Email/get pair, which list and search both are.
//
// Built in one place because the two halves have to agree: "q" is the query's client id AND
// the resultOf the get resolves against. A rename in one copy that missed the other produces
// an unresolved-reference error from the server at runtime, against a live account.
//
// filter is the only axis of variation, and the list form omits it ENTIRELY — not a null,
// not an empty object, which is why this takes a nil map rather than an empty one.
func queryThenGet(accountID string, limit int, filter map[string]any) Request {
	query := map[string]any{"accountId": accountID}
	if filter != nil {
		query["filter"] = filter
	}
	query["sort"] = []any{map[string]any{"property": "receivedAt", "isAscending": false}}
	query["collapseThreads"] = false
	query["limit"] = limit
	return Request{
		Using: []string{CoreCapability, MailCapability},
		MethodCalls: []MethodCall{
			{Name: "Email/query", Args: query, ClientID: "q"},
			{
				Name: "Email/get",
				Args: emailGetArgs(accountID, map[string]any{
					"#ids": map[string]any{
						"resultOf": "q", "name": "Email/query", "path": "/ids",
					},
				}),
				ClientID: "e",
			},
		},
	}
}
