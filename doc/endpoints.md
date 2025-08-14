## API Route Endpoint
<table>
    <thead>
        <tr>
        <th>Method</th>
        <th>Path</th>
        <th>Query string</th>
        <th>Body</th>
        <th>Status</th>
        <th>Response</th>
        </tr>
    </thead>
    <tbody style="vertical-align: top">
        <tr>
            <td >GET</td>
            <td>/api/member</td>
            <td>
                <div>limit: number?</div>
                <div>offset: number?</div>
            </td>
            <td></td>
            <td>200</td>
            <td>
<pre>{ 
    "data": Array&ltMember&gt,
    "count": number,
    "timestamp": number
}<pre>
            </td>
        </tr>
        <tr>
            <td >POST</td>
            <td>/api/member</td>
            <td></td>
            <td>
                <pre>{ 
    "email": string,
    "firstName": string|null?  
    "lastName": string|null?  
    "picture": string|null?  
}</pre>
            </td>
            <td>201</td>
            <td>
<pre>{ 
    "data": Member,
    "timestamp": number
}<pre>
            </td>
        </tr>
        <tr>
            <td>PUT</td>
            <td>/api/member</td>
            <td>
                <div>member: string</div>
            </td>
            <td>
            <pre>{ 
    "firstName": string|null?  
    "lastName": string|null?  
    "picture": string|null?  
}</pre>
            </td>
            <td>204</td>
            <td>
<pre>{ 
    "timestamp": number
}<pre>
            </td>
        </tr>
        <tr>
            <td >GET</td>
            <td>/api/member/{member_id}/task</td>
            <td></td>
            <td></td>
            <td>200</td>
            <td>
<pre>{ 
    "data": Array&ltTask&gt,
    "timestamp": number
}<pre>
            </td>
        </tr>
        <tr>
            <td >GET</td>
            <td>/api/task</td>
            <td>
                <div>before: Date?</div>
                <div>after: Date?</div>
                <div>state: 'completed'|'uncompleted'?</div>
                <div>member: Array&ltstring&gt?</div>
            </td>
            <td></td>
            <td>200</td>
            <td>
<pre>{ 
    "data": Array&ltTask&gt,
    "timestamp": number
}<pre>
            </td>
        </tr>
        <tr>
            <td >POST</td>
            <td>/api/task</td>
            <td>
                <div>member: string</div>
            </td>
            <td>
<pre>{ 
    "memberId": string,
    "title": string,
    "detail": string|null?,
    "completedAt": Date|null?
}<pre>
            </td>
            <td>201</td>
            <td>
<pre>{ 
    "data": Task,
    "timestamp": number
}<pre>
            </td>
        </tr>
        <tr>
            <td >PUT</td>
            <td>/api/task</td>
            <td>
                <div>task: string</div>
            </td>
            <td>
<pre>{ 
    "memberId": string,
    "title": string,
    "detail": string|null?,
    "completedAt": Date|null?
}<pre>
            </td>
            <td>204</td>
            <td>
<pre>{ 
    "timestamp": number
}<pre></td>
        </tr>
        <tr>
            <td >GET</td>
            <td>/api/task/{task_id}</td>
            <td></td>
            <td></td>
            <td>200</td>
            <td>
<pre>{ 
    "data": Task,
    "timestamp": number
}<pre>
            </td>
        </tr>
    </tbody>
</table>


