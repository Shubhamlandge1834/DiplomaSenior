from typing_extensions import TypedDict
from langgraph.graph import START, StateGraph
from langchain_core.prompts import ChatPromptTemplate, HumanMessagePromptTemplate

class SimpleState(TypedDict):
    question: str
    chat_history: str
    answer: str

def build_simple_graph(llm, system_prompt):
    def call_llm(state: SimpleState):
        messages = [
            system_prompt,
            HumanMessagePromptTemplate.from_template(
                "Chat History:\n{chat_history}\n\nUser Question: {question}\nAnswer:"
            )
        ]
        prompt = ChatPromptTemplate.from_messages(messages)
        formatted_messages = prompt.format_messages(
            question=state["question"],
            chat_history=state.get("chat_history", "")
        )
        response = llm.invoke(formatted_messages)
        return {"answer": response.content}

    graph_builder = StateGraph(SimpleState)
    graph_builder.add_node("call_llm", call_llm)
    graph_builder.add_edge(START, "call_llm")
    return graph_builder.compile()
